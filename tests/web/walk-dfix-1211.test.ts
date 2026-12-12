// @vitest-environment jsdom
// Beta walk 12-11, controller decisions D3 and D5 (WALK-GAPS-TRIAGE-1211): Activity names each run by Code's own stage name, and a merge row on Today shows Code's proof counts again.
import { afterEach, expect, it } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { projectActivity } from "../../packages/cloud-server/src/session-activity-routes.js";
import { sessionActivityView, type ActivityEvent, type ActivityOperation } from "../../packages/contracts/src/app-session-activity.js";
import { stepWords } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { todayOf } from "../../packages/ui/src/api/today.js";
import { readTask } from "../../packages/ui/src/api/work-read.js";
import { TodayRowView } from "../../packages/ui/src/screens/today/TodayRowView.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { renderUi } from "./support/render.js";
import { NOW, rowFixture, viewFixture } from "./support/today-fixture.js";

afterEach(() => { cleanup(); });

it("D3 (W1211-11): Cloud passes Code's step name through, and Activity shows it; no agent run is guessed as 'Working on the task'", () => {
 const page = projectActivity({ operations: [
  { operationId: "op-plan", kind: "task", name: "Writing the plan", status: "SUCCEEDED", createdAt: "2026-12-11T10:00:00.000Z" },
  { operationId: "op-build", kind: "task", name: "Building the change", status: "RUNNING", createdAt: "2026-12-11T10:05:00.000Z" },
  { operationId: "op-old", kind: "task", status: "SUCCEEDED", createdAt: "2026-12-11T10:09:00.000Z" },
 ], events: [
  { operationId: "op-plan", sequence: 1, type: "progress", timestamp: "2026-12-11T10:00:01.000Z", payload: { message: "a" } },
  { operationId: "op-build", sequence: 1, type: "progress", timestamp: "2026-12-11T10:05:01.000Z", payload: { message: "b" } },
  { operationId: "op-old", sequence: 1, type: "progress", timestamp: "2026-12-11T10:09:01.000Z", payload: { message: "c" } },
 ], active: true });
 const read = page as { events: ActivityEvent[]; operations: ActivityOperation[] };
 const steps = sessionActivityView(read.events, read.operations).flatMap(item => item.kind === "step" ? [stepWords(item.label, item.name)] : []);
 expect(steps).toEqual(["Writing the plan", "Building the change", "Task"]);
});

it("D5: a row that waits to be merged shows Code's proof counts as chips; a row without them shows none", async () => {
 const proof = { level: "partly_proven", counts: { total: 3, proven: 2, notProven: 1, couldNotCheck: 0, failed: 0 } };
 const merge = readTask(rowFixture("t2aaaaaaaaaaaaaaaaaa", { ...viewFixture("t2", { status: "needs_you", stage: "pull_request", headline: "Ready to merge.", move: { who: "you" }, wait: { code: "READY_TO_MERGE" } }), rowProof: proof } as never));
 const plain = readTask(rowFixture("t3aaaaaaaaaaaaaaaaaa", viewFixture("t3", { status: "needs_you", stage: "plan", headline: "Approve the plan", move: { who: "you" }, wait: { code: "PLAN_APPROVAL" } })));
 const rows = todayOf([merge!, plain!], new Date(NOW)).needsYou;
 expect(rows.find(row => row.id === "t2aaaaaaaaaaaaaaaaaa")?.proof).toEqual(proof.counts);
 expect(rows.find(row => row.id === "t3aaaaaaaaaaaaaaaaaa")?.proof).toBeUndefined();
 const fake = fakeHost();
 renderUi(h(AppHostProvider, { host: fake.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(MemoryRouter, {}, h(MantineDesktopArea, null, ...rows.map(row => h(TodayRowView, { key: row.id, row })))) }) }));
 const chips = await screen.findByTestId("today-proof-counts");
 expect(within(chips).getAllByRole("listitem").map(item => item.textContent)).toEqual(["Proven 2", "Not proven 1", "Couldn't check 0", "Failed 0"]);
 expect(screen.getAllByTestId("today-proof-counts")).toHaveLength(1);
});
