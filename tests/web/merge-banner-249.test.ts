// @vitest-environment jsdom
// G1205-249 (website): the Now bar and the Pull request panel say the same thing about merging, and the press is answered at once.
// (1) The bar reads the Merge section's own `mayMerge`: a person who can merge in Rovara sees "Ready to merge" and a Merge button that opens the panel's confirm; only a person who cannot is sent to GitHub.
// (2) After Code answers the press, the confirm closes and the panel, the pull request row, the bar and the stage badge say Merged from that answer, without waiting for the task's tracking. A truly unknown answer closes the confirm too.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { readDecisions } from "../../packages/ui/src/api/decisions.js";
import { MergeAsk, useMergeAsk } from "../../packages/ui/src/screens/session/stream/MergeAsk.js";
import { mergeAskWords } from "../../packages/ui/src/screens/session/stream/merge-ask-state.js";
import { mergeStageOf, stageStates } from "../../packages/ui/src/screens/session/stream/stages.js";
import { MergeSection } from "../../packages/ui/src/screens/session/MergeSection.js";
import { TaskPageBoundary } from "../../packages/ui/src/screens/session/task-page-policy.js";
import { askMergeConfirm, mergeConfirmAsked, takeMergeConfirmAsk } from "../../packages/ui/src/screens/session/merge-open-request.js";
import { acceptedCovers } from "../../packages/ui/src/screens/session/merge-pending.js";
import { pullRowsOf } from "../../packages/ui/src/screens/session/merge-facts.js";
import { workspaceTask, type ReadTask } from "../../packages/ui/src/screens/session/workspace-types.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { CARDS, decisionsView } from "./support/work-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

beforeEach(() => { localStorage.clear(); });
afterEach(() => { vi.restoreAllMocks();localStorage.clear();cleanup(); });
const SID = SESSION_FIXTURE_ID, HEAD = "a".repeat(40), URL = "https://github.com/acme/payments/pull/42", TASK_HREF = "/app/sessions/" + SID;
const PR = { repository: "acme/payments", number: 42, url: URL, state: "open" as const };
const tracked = (extra: Record<string, unknown> = {}) => ({ orgId: "org_aaaaaaaaaaaaaaaaaaaa", taskId: "11111111-1111-4111-8111-111111111111", repositoryId: "acme/payments", number: 42, version: 1, headSha: HEAD, draft: false, state: "open", baseBranch: "main", ci: "passing", ciBasis: "required", checksEverSeen: true, failingChecks: [], review: "approved", branch: "up_to_date", headByRovara: true, nudges: { count: 0 }, syncs: { day: "2026-10-23", count: 0 }, decisionDigest: "b".repeat(64), observedAt: "2026-10-23T12:00:00.000Z", ...extra });
const READY = { mayMerge: true, ready: true, risk: "low", heads: [{ repositoryId: "acme/payments", number: 42, headSha: HEAD }], pullRequests: [{ repositoryId: "acme/payments", number: 42, url: URL }] };
const MERGED = { status: "MERGED", pullRequests: [{ repositoryId: "acme/payments", number: 42 }] };
const LOST = { error: { code: "RUNTIME_UNAVAILABLE", message: "We couldn't confirm the result yet; checking GitHub. Reload this page in a moment." } };
const sessionOf = (over: Record<string, unknown> = {}) => SessionViewReaderSchema.parse(workspaceFixture({ sessionId: SID }, { pullRequests: [PR], mergeTracking: [tracked()], ...over }));
const taskOf = (over: Record<string, unknown> = {}): ReadTask => workspaceTask(sessionOf(over))!;
const NOT_FOUND = { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
const decisionOf = () => readDecisions(decisionsView(CARDS.map(card => card.kind === "merge" ? { ...card, riskReasons: [] } : card)) as never).find(read => read.card.kind === "merge")!;

/** The page's merge pieces on one query client: the Now bar (compact, as the task page draws it), the stage badge's kind, and the Pull request panel. */
function Page({ task, withPanel, decision }: { task: ReadTask; withPanel: boolean; decision: ReturnType<typeof decisionOf> }) {
 const kind = useMergeAsk(task, SID).kind;
 return h("div", {}, h("p", { "data-testid": "stage-kind" }, kind), h(MergeAsk, { bar: true, decision, task, taskHref: TASK_HREF, sessionId: SID }), withPanel ? h(TaskPageBoundary, { children: h(MergeSection, { sessionId: SID, task }) }) : null);
}

function setup(scene: { task?: ReadTask; readiness?: { status: number; body: unknown }; press?: { status: number; body: unknown }; panel?: boolean }) {
 const task = scene.task ?? taskOf(), posts: Array<Record<string, unknown>> = [];
 const f = fakeHost(async request => {
  if (request.path === "/v1/app/me") return { status: 200, body: { developer: { id: "a1".repeat(32), name: "Ana", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] } };
  if (/\/merge$/u.test(request.path)) { if (request.method === "GET") return scene.readiness ?? NOT_FOUND; posts.push(request.body as Record<string, unknown>); return scene.press ?? NOT_FOUND; }
  // The section's own task read: the same task as before, so the task's tracking LAGS behind the merge (it still says open).
  if (/sessions\/[^/]+$/u.test(request.path) && request.method === "GET") return { status: 200, body: { session: sessionOf() } };
  return NOT_FOUND;
 });
 const router = createMemoryRouter([{ path: "*", element: h(Page, { task, withPanel: scene.panel !== false, decision: decisionOf() }) }], { initialEntries: ["/app/sessions/" + SID] });
 renderUi(h(AppHostProvider, { host: f.host, children: h(MantineProvider, {}, h(QueryClientProvider, { client: createQueryClient(), children: h(RouterProvider, { router }) })) }));
 return { ...f, posts };
}
const bar = () => screen.getByTestId("merge-ask");
const panel = () => screen.getByRole("region", { name: "Merge" });
const headline = () => panel().querySelector(".rv-merge-state")!.textContent;
const rowHead = () => panel().querySelector(".rv-merge-pr .rv-merge-pr-head")!.textContent ?? "";
async function pressMerge() {
 // The section remounts once who you are is read, so it is looked up again, not held.
 fireEvent.click(await screen.findByRole("button", { name: /^Merge #42/u }));
 fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: /^Merge #42/u }));
}

it("one source of truth: the bar's words come from the same merge read the panel uses (mayMerge)", () => {
 const pulls = pullRowsOf(taskOf(), undefined), base = { pulls, merge: undefined, reading: false, held: undefined, draftReason: () => "" };
 expect(mergeAskWords({ ...base, view: READY as never })).toMatchObject({ kind: "ready", question: "Ready to merge.", mergeHere: true });
 const github = mergeAskWords({ ...base, view: { ...READY, mayMerge: false } as never, merge: { ready: true } });
 expect(github).toMatchObject({ kind: "ready", question: "Ready to merge. Merge it on GitHub." });
 expect(github.mergeHere).toBeUndefined();
 expect(mergeAskWords({ ...base, view: undefined, merge: { ready: true } }).mergeHere).toBeUndefined();
 // While the merge read is on its way the bar waits; it does not say GitHub and then change to Merge.
 expect(mergeAskWords({ ...base, view: undefined, merge: { ready: true }, reading: true })).toMatchObject({ kind: "checking" });
 // A merge press that was answered says Merged for the bar, and the stage badge is done.
 expect(mergeAskWords({ ...base, view: READY as never, accepted: true })).toMatchObject({ kind: "merged", question: "Merged." });
 const facts = { merge: "merged" as const, workflow: { stage: "WAIT_FOR_MERGE" }, approved: {} };
 expect(mergeStageOf(facts)).toEqual({ state: "done", words: "Merged" });
 expect(stageStates(facts, ["plan", "changes", "checks", "pull-request"])["pull-request"]).toBe("done");
});

it("acceptedCovers: only an answer that covers every open pull request at the head that was merged", () => {
 const pulls = pullRowsOf(taskOf(), undefined).filter(row => row.state === "open");
 const answer = { v: 1 as const, subject: "s" as never, requestId: "r", acceptedAt: "2026-12-06T10:00:00.000Z", words: "Merged acme/payments #42.", keys: ["acme/payments#42"], heads: [{ repositoryId: "acme/payments", number: 42, headSha: HEAD }] };
 expect(acceptedCovers(answer, pulls)).toBe(true);
 expect(acceptedCovers(undefined, pulls)).toBe(false);
 expect(acceptedCovers({ ...answer, keys: ["acme/other#1"] }, pulls)).toBe(false);
 expect(acceptedCovers({ ...answer, heads: [{ ...answer.heads[0]!, headSha: "c".repeat(40) }] }, pulls)).toBe(false);
 expect(acceptedCovers(answer, [])).toBe(false);
});

it("the ask for the panel's confirm is kept briefly and taken once", () => {
 askMergeConfirm(SID, 1000);
 expect(mergeConfirmAsked(SID, 2000)).toBe(true);
 expect(mergeConfirmAsked("ses_bbbbbbbbbbbbbbbbbbbb", 2000)).toBe(false);
 expect(takeMergeConfirmAsk(SID, 2000)).toBe(true);
 expect(takeMergeConfirmAsk(SID, 2000)).toBe(false);
 askMergeConfirm(SID, 1000);
 expect(takeMergeConfirmAsk(SID, 1000 + 60_000)).toBe(false);
});

it("a person who can merge in Rovara: the bar says Ready to merge and its Merge #42 button opens the panel's own confirm", async () => {
 setup({ readiness: { status: 200, body: READY } });
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("ready"));
 await waitFor(() => expect(headline()).toBe("Ready to merge"));
 expect(bar().textContent).toContain("Ready to merge.");
 for (const words of ["Rovara doesn't merge here", "Merge it on GitHub", "Open on GitHub to merge"]) expect(bar().textContent).not.toContain(words);
 expect(screen.queryByRole("dialog")).toBeNull();
 fireEvent.click(within(bar()).getByRole("link", { name: "Merge #42" }));
 const dialog = await screen.findByRole("dialog");
 expect(dialog.textContent).toContain("Merge #42 into main?");
 expect(within(dialog).getByRole("button", { name: /^Merge #42/u })).toBeTruthy();
});

it("a person who cannot merge in Rovara: the bar says Merge it on GitHub, and the panel agrees", async () => {
 setup({ task: taskOf({ merge: { ready: true } }), readiness: { status: 200, body: { ...READY, mayMerge: false } } });
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("ready"));
 await waitFor(() => expect(headline()).toBe("Ready to merge on GitHub"));
 expect(bar().textContent).toContain("Ready to merge. Merge it on GitHub.");
 expect(within(bar()).getByRole("link", { name: "Open on GitHub to merge" }).getAttribute("href")).toBe(URL);
 expect(screen.queryByRole("link", { name: "Merge #42" })).toBeNull();
 expect(within(panel()).queryByRole("button", { name: /^Merge #42/u })).toBeNull();
});

it("after a successful merge response: the confirm closes at once, and the panel, the pull request row, the bar and the stage badge say Merged while the task's tracking still says open", async () => {
 const f = setup({ readiness: { status: 200, body: READY }, press: { status: 200, body: MERGED } });
 await pressMerge();
 await waitFor(() => expect(headline()).toBe("Merged"));
 expect(screen.queryByRole("dialog")).toBeNull();
 expect(f.posts).toHaveLength(1);
 expect(rowHead()).toContain("Merged");
 expect(rowHead()).not.toContain("Open");
 expect(rowHead()).not.toContain("Merge accepted");
 expect(panel().textContent).toContain("Merged acme/payments #42.");
 expect(within(panel()).queryByRole("button", { name: /^Merge #42/u })).toBeNull();
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("merged"));
 expect(bar().textContent).toContain("Merged.");
 expect(bar().textContent).not.toContain("Ready to merge");
 expect(screen.queryByRole("link", { name: "Merge #42" })).toBeNull();
 expect(screen.getByTestId("stage-kind").textContent).toBe("merged");
});

it("a response that is truly unknown closes the confirm too, and keeps the not-confirmed-yet safety text", async () => {
 const f = setup({ readiness: { status: 200, body: READY }, press: { status: 503, body: LOST } });
 await pressMerge();
 await waitFor(() => expect(headline()).toBe("The result isn't confirmed yet"));
 expect(screen.queryByRole("dialog")).toBeNull();
 expect(panel().textContent).toContain("Its result isn't confirmed.");
 expect(f.posts).toHaveLength(1);
 expect(bar().dataset["mergeAsk"]).not.toBe("merged");
});

it("the bar alone (the panel not mounted) shows Merged from the stored answer of the press", async () => {
 setup({ readiness: { status: 200, body: READY }, press: { status: 200, body: MERGED } });
 await pressMerge();
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("merged"));
 cleanup();
 setup({ panel: false, readiness: { status: 200, body: READY } });
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("merged"));
});
