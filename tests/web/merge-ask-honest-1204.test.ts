// @vitest-environment jsdom
// Batch 1204Y fixes: the Now bar's pull request card says "Ready to merge" only when the Merge section's own facts say so (the same merge read, the task's tracking, Code's proof hold).
// Each state that locks Merge (draft, another person's approval, failing checks, held proof) says so in the bar, with the Merge section's lock line, and offers no merge.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { readDecisions } from "../../packages/ui/src/api/decisions.js";
import { MergeAsk } from "../../packages/ui/src/screens/session/stream/MergeAsk.js";
import { mergeAskWords, type MergeAskInput } from "../../packages/ui/src/screens/session/stream/merge-ask-state.js";
import { workspaceTask } from "../../packages/ui/src/screens/session/workspace-types.js";
import { pullRowsOf } from "../../packages/ui/src/screens/session/merge-facts.js";
import { APPROVAL_WAIT_WORDS } from "../../packages/ui/src/screens/session/merge-facts.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { CARDS, decisionsView, ID } from "./support/work-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

beforeEach(() => { localStorage.clear(); });
afterEach(() => { vi.restoreAllMocks();localStorage.clear();cleanup(); });
const sha = "a".repeat(40), URL = "https://github.com/acme/payments/pull/42";
const APPROVAL = "This pull request needs an approval from someone other than you before it can be merged.";
const tracked = (extra: Record<string, unknown> = {}) => ({ orgId: "org_aaaaaaaaaaaaaaaaaaaa", taskId: "11111111-1111-4111-8111-111111111111", repositoryId: "acme/payments", number: 42, version: 1, headSha: sha, draft: false, state: "open", baseBranch: "main", ci: "passing", ciBasis: "required", checksEverSeen: true, failingChecks: [], review: "approved", branch: "up_to_date", headByRovara: true, nudges: { count: 0 }, syncs: { day: "2026-12-04", count: 0 }, decisionDigest: "b".repeat(64), observedAt: "2026-12-04T10:00:00.000Z", ...extra });
const READY = { mayMerge: true, ready: true, risk: "low", heads: [{ repositoryId: "acme/payments", number: 42, headSha: sha }], pullRequests: [{ repositoryId: "acme/payments", number: 42, url: URL }] };

interface Scene { tracking?: Record<string, unknown>; merge?: { ready: boolean; message?: string }; readiness?: { status: number; body: unknown }; reasons?: string[] }
function setup(scene: Scene) {
 const task = { pullRequests: [{ repository: "acme/payments", number: 42, url: URL, state: "open" }], mergeTracking: [tracked(scene.tracking)], ...(scene.merge === undefined ? {} : { merge: scene.merge }) };
 const session = SessionViewReaderSchema.parse(workspaceFixture({}, task));
 const cards = CARDS.map(card => card.kind === "merge" ? { ...card, riskReasons: scene.reasons ?? [] } : card);
 const decision = readDecisions(decisionsView(cards) as never).find(read => read.card.kind === "merge")!;
 expect(decision.card.taskId ?? ID.merge).toBeDefined();
 const f = fakeHost(async (request) => {
  if (request.path === "/v1/app/me") return { status: 200, body: { developer: { id: "a1".repeat(32), name: "Ana", orgRole: "owner" }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] } };
  if (/\/merge$/u.test(request.path) && request.method === "GET") return scene.readiness ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
 }), query = createQueryClient();
 const router = createMemoryRouter([{ path: "*", element: h(MergeAsk, { decision, task: workspaceTask(session)!, taskHref: "/app/sessions/" + SESSION_FIXTURE_ID, sessionId: SESSION_FIXTURE_ID }) }], { initialEntries: ["/"] });
 renderUi(h(AppHostProvider, { host: f.host, children: h(MantineProvider, {}, h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) })) }));
 return { ...f, mergeReads: () => f.request.mock.calls.filter(([request]) => /\/merge$/u.test(request.path)).length };
}
const bar = () => screen.getByTestId("merge-ask");
const noMergeLink = () => expect(screen.queryByRole("link", { name: "Open on GitHub to merge" })).toBeNull();

it("a draft pull request says it is a draft, locks Merge, and offers no merge", async () => {
 setup({ tracking: { draft: true }, readiness: { status: 200, body: READY } });
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("draft"));
 expect(bar().textContent).toContain("The pull request is still a draft.");
 expect(screen.getByTestId("merge-ask-lock").textContent).toBe("Merge locked until the pull request is marked ready for review.");
 expect(bar().textContent).not.toContain("Ready to merge");
 noMergeLink();
});

it("a pull request that needs another person's approval says what the Merge section says, from the merge read", async () => {
 setup({ readiness: { status: 200, body: { ...READY, ready: false, message: APPROVAL } } });
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("approval"));
 expect(bar().textContent).toContain(APPROVAL_WAIT_WORDS.teammate);
 expect(screen.getByTestId("merge-ask-lock").textContent).toBe("Merge locked until the pull request is approved.");
 expect(bar().textContent).not.toContain("Ready to merge");
 noMergeLink();
});

it("a pull request that needs approval from Code's task facts (no merge read served) says the same", async () => {
 setup({ merge: { ready: false, message: APPROVAL } });
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("approval"));
 expect(screen.getByTestId("merge-ask-lock").textContent).toContain("approved");
 noMergeLink();
});

it("failing checks say so and lock Merge, even when the merge read is ready", async () => {
 setup({ tracking: { ci: "failing", failingChecks: ["unit-tests"] }, readiness: { status: 200, body: READY } });
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("failing"));
 expect(bar().textContent).toContain("Checks are failing on the pull request.");
 expect(bar().textContent).toContain("unit-tests");
 expect(screen.getByTestId("merge-ask-lock").textContent).toBe("Merge locked until the checks pass.");
 noMergeLink();
});

it("held proof says so and locks Merge", async () => {
 setup({ reasons: ["Held as a draft: the change proof is not complete."], readiness: { status: 200, body: READY } });
 await waitFor(() => expect(bar().textContent).toContain("change proof is not complete"));
 expect(bar().textContent).not.toContain("Ready to merge");
 expect(screen.getByTestId("merge-ask-lock")).toBeTruthy();
 noMergeLink();
 cleanup();
 setup({ tracking: { draft: false }, reasons: ["Held: the proof for one requirement is stale."], readiness: { status: 200, body: READY } });
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("held"));
 expect(screen.getByTestId("merge-ask-lock").textContent).toBe("Merge locked while the proof is held.");
 noMergeLink();
});

it("ready, and this person can merge in Rovara (the merge read says mayMerge): it says Ready to merge and offers Merge, not GitHub", async () => {
 const f = setup({ readiness: { status: 200, body: READY } });
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("ready"));
 expect(bar().textContent).toContain("Ready to merge.");
 expect(bar().textContent).not.toContain("Merge it on GitHub");
 expect(bar().textContent).not.toContain("Rovara doesn't merge here");
 expect(screen.queryByTestId("merge-ask-lock")).toBeNull();
 noMergeLink();
 expect(screen.getByRole("link", { name: "Merge #42" }).getAttribute("href")).toBe("/app/sessions/" + SESSION_FIXTURE_ID + "#pull-request");
 expect(f.mergeReads()).toBe(1);
});

it("ready, but this person cannot merge in Rovara (mayMerge false): it says Merge it on GitHub and opens the pull request", async () => {
 setup({ merge: { ready: true }, readiness: { status: 200, body: { ...READY, mayMerge: false } } });
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("ready"));
 expect(bar().textContent).toContain("Ready to merge. Merge it on GitHub.");
 expect(bar().textContent).toContain("Rovara doesn't merge here.");
 expect(screen.queryByTestId("merge-ask-lock")).toBeNull();
 expect(screen.queryByRole("link", { name: "Merge #42" })).toBeNull();
 expect(screen.getByRole("link", { name: "Open on GitHub to merge" }).getAttribute("href")).toBe(URL);
});

it("ready, and the merge read is not served at all: the task's own ready fact says Merge it on GitHub", async () => {
 setup({ merge: { ready: true } });
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("ready"));
 expect(bar().textContent).toContain("Ready to merge. Merge it on GitHub.");
 expect(screen.queryByRole("link", { name: "Merge #42" })).toBeNull();
 expect(screen.getByRole("link", { name: "Open on GitHub to merge" }).getAttribute("href")).toBe(URL);
});
it("with no answer yet it does not claim ready; with none ever served it says to merge on GitHub", async () => {
 setup({});
 expect(bar().textContent).not.toContain("Ready to merge");
 await waitFor(() => expect(bar().dataset["mergeAsk"]).toBe("unknown"));
 expect(bar().textContent).not.toContain("Ready to merge");
 noMergeLink();
});

const pull = (extra: Record<string, unknown> = {}) => pullRowsOf(workspaceTask(SessionViewReaderSchema.parse(workspaceFixture({}, { pullRequests: [{ repository: "acme/payments", number: 42, url: URL, state: "open" }], mergeTracking: [tracked(extra)] })))!, undefined);
const words = (extra: Partial<MergeAskInput> = {}, tracking: Record<string, unknown> = {}) => mergeAskWords({ pulls: pull(tracking), merge: undefined, view: undefined, reading: false, held: undefined, draftReason: () => "", ...extra });
it("the other locks: a reviewer's request, a conflict, a moved head, a read still in flight, Code's own not-ready words", () => {
 expect(words({ merge: { ready: true } }, { review: "changes_requested" }).kind).toBe("changes");
 expect(words({ merge: { ready: true } }, { branch: "conflicted" }).kind).toBe("conflict");
 expect(words({ pulls: pull().map(row => ({ ...row, drift: true })), merge: { ready: true } }).kind).toBe("changed");
 expect(words({ reading: true }).kind).toBe("checking");
 const notReady = words({ merge: { ready: false, message: "Checks haven't passed on the latest code." } });
 expect(notReady).toMatchObject({ kind: "not_ready", reason: "Checks haven't passed on the latest code." });
 expect(words({ merge: { ready: true } }).kind).toBe("ready");
 expect(words({ pulls: [] }).kind).toBe("unknown");
});
