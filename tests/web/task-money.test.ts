// @vitest-environment jsdom
import type { TaskMoneyV1 } from "../../packages/contracts/src/task-money.js";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { createMemoryRouter, RouterProvider } from "react-router";
import { SessionTile } from "../../packages/ui/src/screens/live/SessionTile.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { liveFixture } from "./support/live-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { acceptSessionRead } from "../../packages/ui/src/api/sessions.js";
import { acceptLivePage, mergeLiveTiles } from "../../packages/ui/src/api/live.js";
import * as work from "../../packages/ui/src/api/work.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { sessionFixture } from "./support/session-fixture.js";
const money = (revision = 1) => ({ ...(JSON.parse(readFileSync("contracts/shared/task-money.v1.json", "utf8")) as { examples: TaskMoneyV1[] }).examples[0]!, revision });
it("merges finance revisions independently of session and live workflow timestamps", () => {
 const previous = sessionFixture({ money: money(8) }), next = sessionFixture({ money: money(7), updatedAt: "2026-10-24T00:00:00.000Z" });
 expect(acceptSessionRead(previous, next)).toMatchObject({ updatedAt: next.updatedAt, money: { revision: 8 } });
 expect(acceptSessionRead(next, previous)).toMatchObject({ updatedAt: next.updatedAt, money: { revision: 8 } });
 const tile = (rev: number, updatedAt: string) => ({ sessionId: previous.sessionId, money: money(rev), updatedAt }) as never;
 const before = { tiles: [tile(8, previous.updatedAt)] } as never, after = { tiles: [tile(7, next.updatedAt)] } as never;
 expect(acceptLivePage(before, after).tiles[0]?.money?.revision).toBe(8);
 expect(mergeLiveTiles([before, after])[0]?.money?.revision).toBe(8);
 expect(acceptSessionRead(previous, sessionFixture()).money).toBeUndefined();
});
it("uses financial revision for work rows while absent money remains unavailable", () => {
 const accept = Reflect.get(work, "acceptWorkTasks");
 expect(accept).toBeTypeOf("function");
 const raw = { taskId: "money-task", title: "Task", project: "payments", status: "CLOSED", updatedAt: "2026-11-18T00:00:00.000Z", money: money(8), spent: { usd: 999 } };
 const old = work.readTask(raw)!, next = work.readTask({ ...raw, money: money(7) })!;
 expect(accept([old], [next])[0]?.money?.revision).toBe(8);
 expect(accept([old], [work.readTask({ ...raw, money: undefined })!])[0]?.money).toBeUndefined();
});

it("shows the same provisional receipt on the live tile", () => {
 const f = fakeHost(), tile = liveFixture({ money: money() });
 const router = createMemoryRouter([{ path: "/", element: h(SessionTile, { tile, onChanged: () => Promise.resolve() }) }], { initialEntries: ["/"] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(RouterProvider, { router }) }) }));
 expect(screen.getByText("under $0.01 (not yet confirmed)")).toBeTruthy();
 expect(screen.queryByText("$1.20")).toBeNull(); view.unmount();
});
