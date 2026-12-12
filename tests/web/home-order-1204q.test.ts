// @vitest-environment jsdom
// Lane 1204Q (website): one steady number, plain loading, order by urgency then newest, plain counts and words (G1204-77, -78, -79, -82, -83, -85, -92, -97, -98, -99, -107).
import { expect, it } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { useNeedsYou } from "../../packages/ui/src/api/needs-you.js";
import { tabCount } from "../../packages/ui/src/screens/work/WorkPreviewScreen.js";
import { startPlanningUpTo } from "../../packages/ui/src/screens/project/StartEstimateComparison.js";
import { parsePreviewV2 } from "@agentx/contracts/web";
import { plannedQuoteFixture } from "./support/start-preview-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { TASKS, decisionsView } from "./support/work-fixture.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import type { ReactNode } from "react";

/** A host whose answers the test controls, one path at a time (a path may hold its answer back until released). */
function controlled(answers: Record<string, () => Promise<ApiResponse> | ApiResponse>) {
 const f = fakeHost(async (request: ApiRequest) => (answers[request.path] ?? (() => ({ status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } })))());
 const query = createQueryClient();
 const wrapper = ({ children }: { children: ReactNode }) => h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children }) });
 return { ...f, query, wrapper };
}
const held = () => { let release!: (answer: ApiResponse) => void;const promise = new Promise<ApiResponse>(resolve => { release = resolve; });return { promise, release }; };
const sessions = (tasks: unknown[]): ApiResponse => ({ status: 200, body: { tasks } });
const home = (total: number): ApiResponse => ({ status: 200, body: { cards: [], total } });
const none: ApiResponse = { status: 200, body: decisionsView([]) };

it("the number is steady: a read that lands before the others never shows as a count of its own, and a failed read keeps what it last had", async () => {
 let homeAnswer: () => Promise<ApiResponse> | ApiResponse = () => home(5);
 const second = held();
 let tasksCalls = 0;
 const f = controlled({
  "/v1/app/home": () => homeAnswer(), "/v1/app/decisions": () => none, "/v1/app/lessons/inbox": () => ({ status: 200, body: { state: "on", batches: [], unavailable: [] } }),
  "/v1/app/sessions": () => (++tasksCalls === 1 ? sessions([]) : second.promise),
 });
 const { result } = renderHook(() => useNeedsYou(), { wrapper: f.wrapper });
 await waitFor(() => expect(result.current.needs?.count).toBe(5));
 // Home's new total lands first (7) while the task list is still being read again: the number stays 5 until both have answered.
 homeAnswer = () => home(7);
 await f.query.invalidateQueries({ queryKey: ["home"], refetchType: "none" });
 void f.query.refetchQueries({ queryKey: ["home"] });
 void f.query.refetchQueries({ queryKey: ["work", "tasks"] });
 await waitFor(() => expect(f.query.getQueryData(["home"])).toMatchObject({ total: 7 }));
 expect(result.current.needs?.count).toBe(5);
 second.release(sessions([]));
 await waitFor(() => expect(result.current.needs?.count).toBe(7));
 // The Home read now fails: its last answer still counts (it is not read as zero), so the badge does not fall.
 homeAnswer = () => ({ status: 500, body: { error: { code: "INTERNAL", message: "Try again." } } });
 await f.query.refetchQueries({ queryKey: ["home"] });
 await waitFor(() => expect(f.query.getQueryState(["home"])?.status).toBe("error"));
 expect(result.current.needs?.count).toBe(7);
});

it("Work's tab counts say 'or more' in words while Code has more, and show nothing for an empty tab they cannot count", () => {
 expect(tabCount(33, true)).toBe("33 or more");
 expect(tabCount(0, true)).toBeUndefined();
 expect(tabCount(0, false)).toBe("0");
 expect(tabCount(12, false)).toBe("12");
});

it("a Full quote that prices only planning gives the button a figure: 'planning up to $0.60'", () => {
 const quote = parsePreviewV2(plannedQuoteFixture())!;
 expect(startPlanningUpTo(quote, "full")).toBe("$0.60");
 expect(startPlanningUpTo(quote, "quick")).toBeUndefined();
});
void TASKS;
