// @vitest-environment jsdom
// Batch 1205G: the small pure rules behind the setup and start gaps: when words name a change (gap 11), where the repo picker's note points (gap 14), what counts as Answered (item A), and the sidebar and project reads that no
// longer flicker or go empty (gaps 20 and 21).
import { describe, expect, it } from "vitest";
import { namesAChange } from "../../packages/ui/src/screens/answers/answer-text.js";
import { installationSettingsUrl } from "../../packages/ui/src/screens/onboarding/steps/MissingRepoNote.js";
import { isAnswered } from "../../packages/ui/src/screens/session/AnsweredSection.js";
import { wikiOffered } from "../../packages/ui/src/api/wiki.js";
import { skillsOffered } from "../../packages/ui/src/api/skills.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { setupIsLate } from "../../packages/ui/src/screens/session/TaskSetupOverlay.js";

describe("words that name a change", () => {
  it("says yes for a file or an action and no for a question", () => {
    expect(namesAChange("Update README.md to mention the new flag")).toBe(true);
    expect(namesAChange("Fix the login redirect")).toBe(true);
    expect(namesAChange("src/app/main.ts has a typo")).toBe(true);
    expect(namesAChange("Why does the build fail?")).toBe(false);
    expect(namesAChange("")).toBe(false);
    expect(namesAChange("How does auth work")).toBe(false);
  });
});
describe("the GitHub App's settings link", () => {
  it("is the person's or the organization's own installation page, and nothing for a bad login", () => {
    expect(installationSettingsUrl({ installationId: 42, accountLogin: "acme", accountType: "Organization" })).toBe("https://github.com/organizations/acme/settings/installations/42");
    expect(installationSettingsUrl({ installationId: 42, accountLogin: "maya", accountType: "User" })).toBe("https://github.com/settings/installations/42");
    expect(installationSettingsUrl({ installationId: 0, accountLogin: "acme" })).toBeUndefined();
    expect(installationSettingsUrl({ installationId: 42, accountLogin: "a/b" })).toBeUndefined();
  });
});
describe("Answered", () => {
  it("is the workflow outcome ANSWERED, whatever the status says", () => {
    expect(isAnswered({ workflow: { outcome: "ANSWERED" } } as never)).toBe(true);
    expect(isAnswered({ workflow: { outcome: "MERGED" } } as never)).toBe(false);
    expect(isAnswered({})).toBe(false);
    expect(isAnswered(undefined)).toBe(false);
  });
});
describe("the Wiki and Skills tabs on a later failed read", () => {
  const failed = (status: number) => ({ isSuccess: false, isError: true, error: new ApiError(status, "X", "x"), data: [] });
  it("stay offered when a list already read fails to refresh, and go only for a refusal", () => {
    expect(wikiOffered(failed(503))).toBe(true);
    expect(skillsOffered(failed(503))).toBe(true);
    expect(wikiOffered(failed(403))).toBe(false);
    expect(skillsOffered(failed(404))).toBe(false);
  });
});
describe("a setup that takes longer than usual", () => {
  it("is late after 8 minutes, not 3", () => {
    expect(setupIsLate(4 * 60_000)).toBe(false);
    expect(setupIsLate(7 * 60_000)).toBe(false);
    expect(setupIsLate(8 * 60_000 + 1)).toBe(true);
  });
});

// Answered, on both data shapes: the old one (Code's task status SUCCEEDED or CLOSED with workflow outcome ANSWERED) and the new one (the task's own ANSWERED status). Nothing here is ever "Finished" or "Done".
import { screen } from "@testing-library/react";
import { readTask, workRow } from "../../packages/ui/src/api/work.js";
import { workRow as readRow, readTask as readTaskRead, ANSWERED_ROW_WORDS } from "../../packages/ui/src/api/work-read.js";
import { SessionHeader } from "../../packages/ui/src/screens/session/SessionHeader.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { answeredSession } from "./support/answered-fixture.js";

const rawTask = (status: string, workflow: Record<string, unknown> | undefined, extra: Record<string, unknown> = {}) => ({ taskId: "11111111-1111-4111-8111-111111111111", title: "What does retry do?", project: "payments", status, updatedAt: "2026-12-04T10:00:00.000Z", createdAt: "2026-12-04T09:00:00.000Z", workflow, ...extra });
const NOW = new Date("2026-12-04T11:00:00.000Z");
describe("the Work list row of an Answered task", () => {
  const shapes: Array<[string, string, Record<string, unknown> | undefined, Record<string, unknown>]> = [
    ["old: SUCCEEDED, complete, outcome ANSWERED", "SUCCEEDED", { stage: "CLOSED", state: "COMPLETE", outcome: "ANSWERED" }, {}],
    ["old: CLOSED-stage workflow, row outcome only", "SUCCEEDED", { stage: "CLOSED", state: "COMPLETE" }, { outcome: "ANSWERED" }],
    ["new: its own ANSWERED status with the workflow", "ANSWERED", { stage: "CLOSED", state: "COMPLETE", outcome: "ANSWERED" }, {}],
    ["new: its own ANSWERED status, workflow not read", "ANSWERED", undefined, {}],
  ];
  for (const [label, status, workflow, extra] of shapes) it(`says Answered, not Finished: ${label}`, () => {
    const a = workRow(readTask(rawTask(status, workflow, extra))!, undefined, NOW), b = readRow(readTaskRead(rawTask(status, workflow, extra))!, undefined, NOW);
    for (const row of [a, b]) { expect(row.line).toBe(ANSWERED_ROW_WORDS);expect(row.line).not.toMatch(/finished|done/iu);expect(row.group).toBe("done"); }
  });
  it("still says Finished for a finished task that changed code", () => {
    expect(workRow(readTask(rawTask("SUCCEEDED", { stage: "VERIFY", state: "COMPLETE", outcome: "PASSED" }))!, undefined, NOW).line).toBe("Finished");
  });
});
describe("the task page header of an Answered task", () => {
  it("says Answered with 'No code changed' and never Finished or Done, on the old shape and with the task's own ANSWERED status", () => {
    for (const status of ["CLOSED", "ANSWERED"]) {
      const view = answeredSession();
      if (view.body.kind === "task") (view.body.task as { status: string }).status = status;
      const ui = renderUi(h(SessionHeader, { session: view, onAction: () => undefined }));
      const header = screen.getByTestId("session-header");
      expect(screen.getByTestId("session-status").textContent).toContain("Answered");
      expect(screen.getByTestId("session-answered-note").textContent).toBe("No code changed");
      expect(header.textContent).not.toMatch(/\bFinished\b|\bDone\b/u);
      ui.unmount();
    }
  });
});
