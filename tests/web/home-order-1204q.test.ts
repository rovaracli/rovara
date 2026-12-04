// @vitest-environment jsdom
// Lane 1204Q (website): one steady number, plain loading, order by urgency then newest, plain counts and words (G1204-77, -78, -79, -82, -83, -85, -92, -97, -98, -99, -107).
import { expect, it } from "vitest";
import { renderHook, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { HomeResponseSchema, type SessionActivityItem } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { newestDecisionsFirst, useNeedsYou } from "../../packages/ui/src/api/needs-you.js";
import { readDecisions } from "../../packages/ui/src/api/decisions.js";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import { HomeScreen } from "../../packages/ui/src/screens/home/HomeScreen.js";
import { tabCount } from "../../packages/ui/src/screens/work/WorkPreviewScreen.js";
import { groupActivity } from "../../packages/ui/src/screens/session/stream/meta-groups.js";
import { statusWords, stepWords } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { isNotFoundMiss } from "../../packages/ui/src/screens/session/stream/critic-text.js";
import { LIMIT_AFTER_PLANNING_WORDS, LIMIT_WHEN_APPROVED_WORDS } from "../../packages/ui/src/screens/session/stream/StreamCostLine.js";
import { startPlanningUpTo } from "../../packages/ui/src/screens/project/StartEstimateComparison.js";
import { parsePreviewV2 } from "@agentx/contracts/web";
import { plannedQuoteFixture } from "./support/start-preview-fixture.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { CARDS, ID, TASKS, decisionsView } from "./support/work-fixture.js";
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

it("Home says it is loading, in words, instead of a blank grey bar", async () => {
 const never = held();
 const f = controlled({ "/v1/app/home": () => never.promise, "/v1/app/sessions": () => sessions([]), "/v1/app/decisions": () => none, "/v1/app/lessons/inbox": () => ({ status: 200, body: { state: "on", batches: [], unavailable: [] } }) });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: f.query, children: h(MemoryRouter, { children: h(Announcer, { children: h(HomeScreen, {}) }) }) }) }));
 const loading = await screen.findByTestId("home-loading");
 expect(within(loading).getByText("Loading your work…")).toBeTruthy();
 // No count is said before the reads behind it have answered.
 expect(screen.queryByText(/things? needs? you|things? need you/u)).toBeNull();
 never.release({ status: 200, body: HomeResponseSchema.parse({ cards: [], total: 0 }) });
 ui.unmount();
});

it("decision cards are newest first, whatever order the server sent them", () => {
 const day = (n: number) => new Date(Date.parse("2026-11-15T12:00:00.000Z") - n * 864e5).toISOString();
 const read = readDecisions(DecisionCardsViewReaderSchema.parse(decisionsView([{ ...CARDS[0]!, id: "approve_plan:old", taskId: ID.running, createdAt: day(3) }, { ...CARDS[0]!, createdAt: day(0) }])));
 expect(newestDecisionsFirst(read).map(decision => decision.card.taskId)).toEqual([ID.plan, ID.running]);
 expect(newestDecisionsFirst(read.slice(0, 1)).length).toBe(1);
});

it("Work's tab counts say 'or more' in words while Code has more, and show nothing for an empty tab they cannot count", () => {
 expect(tabCount(33, true)).toBe("33 or more");
 expect(tabCount(0, true)).toBeUndefined();
 expect(tabCount(0, false)).toBe("0");
 expect(tabCount(12, false)).toBe("12");
});

const step = (operationId: string, label: string, status: string, sequence = 0): SessionActivityItem => ({ kind: "step", operationId, sequence, at: "2026-12-04T15:00:00.000Z", label, status });
it("the step status 'dispatching' reads 'starting'", () => {
 expect(statusWords("DISPATCHING")).toBe("starting");
 expect(stepWords("task") + " · " + statusWords("dispatching")).toBe("Working on the task · starting");
});
it("the second time the project is prepared (after the plan is approved) reads as installing the dependencies for the build", () => {
 const items = [step("op1", "prepare", "SUCCEEDED"), step("op2", "plan", "SUCCEEDED"), step("op3", "prepare", "SUCCEEDED")];
 const words = groupActivity(items, new Set()).flatMap(entry => entry.kind === "item" && entry.item.kind === "step" ? [stepWords(entry.item.label) + " · " + statusWords(entry.item.status ?? "")] : []);
 expect(words).toEqual(["Getting the project ready · done", "Plan · done", "Installing dependencies for the build · done"]);
 // The same prepare operation said twice (waiting, then done) is still one setup.
 expect(groupActivity([step("op1", "prepare", "RUNNING"), step("op1", "prepare", "SUCCEEDED", 1)], new Set()).flatMap(entry => entry.kind === "item" && entry.item.kind === "step" ? [entry.item.label] : [])).toEqual(["prepare"]);
});
it("a shell command that found nothing is an exploration miss, not a red failure", () => {
 const looking = JSON.stringify({ command: "cat README.md" });
 expect(isNotFoundMiss("bash", "cat: README.md: No such file or directory", looking)).toBe(true);
 expect(isNotFoundMiss("bash", "grep: README.md: No such file or directory", JSON.stringify({ command: "grep -n x README.md" }))).toBe(true);
 // A command that builds or runs something is a real failure, whatever it says; so is a chain.
 expect(isNotFoundMiss("bash", "sh: ./build.sh: No such file or directory", JSON.stringify({ command: "./build.sh" }))).toBe(false);
 expect(isNotFoundMiss("bash", "No such file or directory", JSON.stringify({ command: "cat a && npm test" }))).toBe(false);
 expect(isNotFoundMiss("bash", "No such file or directory")).toBe(false);
 expect(isNotFoundMiss("bash", "npm ERR! test failed")).toBe(false);
});
it("only a lone read-only command is an exploration miss: quotes, chains, pipes, redirects and substitutions never hide a real failure (G1204-98)", () => {
 const miss = (command: string, result = "No such file or directory") => isNotFoundMiss("bash", result, JSON.stringify({ command }));
 expect(miss('grep -n "title" README.md')).toBe(true);
 expect(miss("ls docs")).toBe(true);
 // A quote in the command must not end the check early (the JSON text holds it as \").
 expect(miss('grep "x" f && rm y')).toBe(false);
 expect(miss('cat "a b" ; npm test')).toBe(false);
 for (const command of ["cat a || pytest", "ls | xargs rm", "cat a > b", "cat a < b", "cat $(npm test)", "cat `npm test`", "ls &", "cat a\nnpm test", "find . -delete", "find . -name x -exec rm {} +", "rg --pre ./run x", "grep x f # && ok"]) expect(miss(command), command).toBe(false);
 // A missing program is a real failure, not a missing file.
 expect(miss("rg foo", "rg: command not found")).toBe(false);
 // A call cut short by the clip (no closing quote) is never judged by its start.
 expect(isNotFoundMiss("bash", "No such file or directory", '{"command":"cat a && npm te')).toBe(false);
 expect(isNotFoundMiss("bash", "No such file or directory", '{"command":"cat a')).toBe(false);
});
it("the cost line and the plan card say the one same phrase for when the limit is set", () => {
 expect(LIMIT_AFTER_PLANNING_WORDS).toBe(LIMIT_WHEN_APPROVED_WORDS);
});
it("a Full quote that prices only planning gives the button a figure: 'planning up to $0.60'", () => {
 const quote = parsePreviewV2(plannedQuoteFixture())!;
 expect(startPlanningUpTo(quote, "full")).toBe("$0.60");
 expect(startPlanningUpTo(quote, "quick")).toBeUndefined();
});
void TASKS;
