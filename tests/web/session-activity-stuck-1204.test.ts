// @vitest-environment jsdom
// BETA 2026-12-04 (review of #504): the activity feed reads in a loop that waits for each read before it plans the next, so one read that never answers (a stalled connection) stopped the feed for good.
// A read with no answer for 20 s is now given up on: the panel says it is retrying and asks again.
import { afterEach, expect, it, vi } from "vitest";
import { act, screen } from "@testing-library/react";
import type { ActivityEvent } from "@agentx/contracts/web";
import { ActivityPanel } from "../../packages/ui/src/screens/session/ActivityPanel.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { h } from "./support/h.js";

afterEach(() => { vi.useRealTimers(); });
const OP = { operationId: "op-1", kind: "task", step: "build", status: "RUNNING", createdAt: "2026-12-04T10:00:00.000Z" };
const message = (sequence: number, text: string): ActivityEvent => ({ operationId: "op-1", sequence, type: "progress", timestamp: `2026-12-04T10:00:${String(sequence).padStart(2, "0")}.000Z`, payload: { type: "message_end", message: { role: "assistant", content: [{ type: "text", text }] } } });

it("a read of the activity that never answers does not stop the feed: the next lines still show", async () => {
 vi.useFakeTimers();
 let reads = 0;
 const f = fakeHost(async () => {
  reads++;
  if (reads === 2) return new Promise<never>(() => undefined);
  return { status: 200, body: { operations: [OP], events: reads === 1 ? [message(1, "Writing the first part")] : [message(1, "Writing the first part"), message(2, "Writing the second part")], cursor: "c" + String(reads), active: true } };
 });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(MantineAppearance, null, h(ActivityPanel, { id: SESSION_FIXTURE_ID })) }));
 try {
  await act(async () => { await vi.advanceTimersByTimeAsync(500); });
  expect(screen.queryByText("Writing the first part")).not.toBeNull();
  for (let second = 0; second < 90 && screen.queryByText("Writing the second part") === null; second++) await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  expect(screen.queryByText("Writing the second part")).not.toBeNull();
 } finally { ui.unmount(); }
}, 30_000);
