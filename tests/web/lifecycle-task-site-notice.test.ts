// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { SetupJournalReplySchema } from "@agentx/contracts/web";
import { TaskSiteNoticeView } from "../../packages/ui/src/screens/session/TaskSiteNoticeView.js";

afterEach(cleanup);

const journal = SetupJournalReplySchema.parse({
 status: "ready",
 entries: [{ n: 4, source: "agent", command: "pytest tests/refunds -q", exitCode: 1, durationMs: 12_000, timedOut: false, flagged: false, blockedHosts: ["api.paymock.example"], tail: "ConnectionError: api.paymock.example refused", startedAt: "2026-11-20T15:08:00.000Z" }],
 hostAsks: [],
});

describe("TaskSiteNoticeView", () => {
 it("shows the exact host and command from blocked-run evidence", () => {
  render(createElement(TaskSiteNoticeView, { project: "payments", state: { kind: "blocked", journal, entryN: 4 } }));

  expect(screen.getByRole("heading", { name: "A setup run recorded a blocked address" })).toBeTruthy();
  expect(screen.getByText("api.paymock.example")).toBeTruthy();
  expect(screen.getByText("pytest tests/refunds -q")).toBeTruthy();
 });

 it("drops cached blocked evidence when the latest read fails", () => {
  const { rerender } = render(createElement(TaskSiteNoticeView, { project: "payments", state: { kind: "blocked", journal, entryN: 4 } }));
  rerender(createElement(TaskSiteNoticeView, { project: "payments", state: { kind: "read-failed" } }));

  expect(screen.getByRole("alert").textContent).toContain("could not be read");
  expect(screen.queryByText("api.paymock.example")).toBeNull();
  expect(screen.queryByText("pytest tests/refunds -q")).toBeNull();
 });
});
