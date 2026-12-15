// @vitest-environment jsdom
// 12-14 beta: Today's list took 7-8 s at Code because it asked for a page of 50 and draws 20. Today now asks for 20, under its own query key, so the Tasks page (and the sidebar's active list) keep the page of 50 and the two never replace each other.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { TODAY_LIST_ROWS, TODAY_TASKS_KEY } from "../../packages/ui/src/api/today.js";
import { fakeTime, mountToday, needsRow, taskId, workingRow } from "./support/today-ux-fixture.js";

afterEach(() => { cleanup();vi.useRealTimers();localStorage.clear(); });

describe("Today asks for the rows it can draw", () => {
 it("sends limit=20 on its one list read, and keeps the answer under its own key, not the Tasks page's", async () => {
  fakeTime();
  const f = mountToday({ rows: [needsRow(taskId("n", 1), "Approve the plan", 4), workingRow(taskId("r", 2), "Add pagination")] });
  await screen.findByTestId("today-needs-you");
  expect(TODAY_LIST_ROWS).toBe(20);
  expect(f.calls("/v1/app/sessions").map(request => request.path)).toEqual(["/v1/app/sessions?limit=20"]);
  expect(f.query.getQueryData(TODAY_TASKS_KEY)).toHaveLength(2);
  // The Tasks page's page of 50 is a different cache entry, never filled (or overwritten) by Today's 20.
  expect(f.query.getQueryData(["work", "tasks"])).toBeUndefined();
  expect(TODAY_TASKS_KEY.slice(0, 2)).toEqual(["work", "tasks"]);
 });
});
