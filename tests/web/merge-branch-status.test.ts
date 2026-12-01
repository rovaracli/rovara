// @vitest-environment jsdom
// PR-SYNC-2 (owner 2026-11-30): each open pull request on the Merge card carries ONE line about keeping it up to date, in Code's words, and where Code says pressing helps, one button, "Update now". The press names the head the page
// was shown and nothing else; Code's refusal is shown in Code's words; a line Code does not offer the button for, or a head the page cannot name, shows no button.
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { createCandidateManifest } from "@agentx/contracts";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { MergeSection } from "../../packages/ui/src/screens/session/MergeSection.js";
import { workspaceTask } from "../../packages/ui/src/screens/session/workspace-types.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
const id = "ses_aaaaaaaaaaaaaaaaaaaa", org = "org_aaaaaaaaaaaaaaaaaaaa", person = "a1".repeat(32), sha = "a".repeat(40);
const LINE = { repositoryId: "acme/payments", number: 42, headSha: sha, kind: "idle", text: "Paused: no activity for 3 days.", updateNow: true };

function setup(readiness: Record<string, unknown>, update?: () => Promise<{ status: number; body: unknown }>) {
 localStorage.clear();
 function session() {
  const candidate = createCandidateManifest([{ repositoryId: "payments", commitSha: "c".repeat(40), treeSha: "d".repeat(40), baseCommitSha: "e".repeat(40) }]);
  const base = { ...workspaceWorkflow(), stage: "WAIT_FOR_MERGE", state: "WAITING", revision: 9, candidate, verification: { candidateDigest: candidate.digest, producer: "check-runner", environmentId: "fixture-worker", recordedAt: "2026-10-23T12:00:00.000Z", results: [{ checkId: "unit", status: "PASS" }] },
   reviews: (["CRITIC", "SECURITY"] as const).map((role, index) => ({ operationId: `7777777${String(index)}-7777-4777-8777-777777777777`, candidateDigest: candidate.digest, role, provider: "fixture", version: "1", status: "PASS", findings: [], readOnly: true, recordedAt: "2026-10-23T12:00:00.000Z" })),
   pullRequests: [{ repositoryId: "payments", number: 42, url: "https://github.com/acme/payments/pull/42", headSha: sha, candidateDigest: candidate.digest, required: true, state: "OPEN" }], pullRequestUpdatedAt: "2026-10-23T12:00:00.000Z" };
  return SessionViewReaderSchema.parse(workspaceFixture({ sessionId: id }, { status: "SUCCEEDED", workflow: base, pullRequests: [{ repository: "acme/payments", number: 42, url: "https://github.com/acme/payments/pull/42", state: "open" }] }));
 }
 const f = fakeHost(async request => {
  if (request.path === "/v1/app/me") return { status: 200, body: { developer: { id: person, name: "Ana", orgRole: "owner" }, org: { orgId: org, name: "Acme", plan: "team" }, identities: [] } };
  if (request.path.endsWith("/merge/update") && request.method === "POST") return update === undefined ? { status: 200, body: { status: "UPDATE_REQUESTED", pullRequests: [{ repositoryId: "acme/payments", number: 42 }] } } : update();
  if (request.path.endsWith("/merge")) return { status: 200, body: { mayMerge: true, ready: false, message: "The branch is behind main.", heads: [{ repositoryId: "acme/payments", number: 42, headSha: sha }], pullRequests: [{ repositoryId: "acme/payments", number: 42 }], risk: "low", ...readiness } };
  return { status: 200, body: { session: session() } };
 });
 const query = createQueryClient();
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MergeSection, { sessionId: id, task: workspaceTask(session())! }) }) }));
 return { ...f, updates: () => f.request.mock.calls.filter(([request]) => request.path.endsWith("/merge/update") && request.method === "POST") };
}
afterEach(() => { vi.useRealTimers();vi.restoreAllMocks();localStorage.clear();cleanup(); });

it("says the one line, and presses Update now with exactly the head it was shown", async () => {
 const f = setup({ branch: [LINE] });
 expect(await screen.findByText("Paused: no activity for 3 days.")).toBeTruthy();
 expect(screen.getByTestId("pr-sync").getAttribute("data-kind")).toBe("idle");
 fireEvent.click(await screen.findByRole("button", { name: "Update now" }));
 await waitFor(() => expect(f.updates()).toHaveLength(1));
 const [request] = f.updates()[0]!;
 expect(request.path).toBe(`/v1/app/sessions/${id}/merge/update`);
 expect(request.body).toEqual({ expectedHeads: [{ repositoryId: "acme/payments", number: 42, headSha: sha }] });
 expect(await screen.findByText(/Asked Rovara to update it at \d{2}:\d{2}\. It starts on its next pass\./u)).toBeTruthy();
});

it("shows Code's words for a refusal and sends nothing else", async () => {
 const f = setup({ branch: [LINE] }, async () => ({ status: 409, body: { error: { code: "MERGE_NOT_READY", message: "This pull request changed since you looked. Reload the page and try again." } } }));
 fireEvent.click(await screen.findByRole("button", { name: "Update now" }));
 expect(await screen.findByText("This pull request changed since you looked. Reload the page and try again.")).toBeTruthy();
 expect(f.updates()).toHaveLength(1);
});

it("shows a line Code does not offer the button for as a line only", async () => {
 const f = setup({ branch: [{ ...LINE, kind: "base_failing", text: "main is failing its checks. Waiting for it to pass.", updateNow: false }] });
 expect(await screen.findByText("main is failing its checks. Waiting for it to pass.")).toBeTruthy();
 await act(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
 expect(screen.queryByRole("button", { name: "Update now" })).toBeNull();
 expect(f.updates()).toHaveLength(0);
});

it("shows no line, and no button, where Code sent none (an older Code)", async () => {
 setup({});
 expect(await screen.findByText("The branch is behind main.")).toBeTruthy();
 await act(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
 expect(screen.queryByTestId("pr-sync")).toBeNull();
});

it("never hides the button without a word: a line with no head says it cannot be sent from this page", async () => {
 const f = setup({ heads: undefined, branch: [{ ...LINE, headSha: undefined }] });
 expect(await screen.findByText("Paused: no activity for 3 days.")).toBeTruthy();
 expect(await screen.findByText("Update now can't be sent from this page. Reload it.")).toBeTruthy();
 expect(screen.queryByRole("button", { name: "Update now" })).toBeNull();
 expect(f.updates()).toHaveLength(0);
});

it("presses with the head the LINE was read for, not the merge heads", async () => {
 const other = "b".repeat(40);
 const f = setup({ branch: [{ ...LINE, headSha: other }] });
 fireEvent.click(await screen.findByRole("button", { name: "Update now" }));
 await waitFor(() => expect(f.updates()).toHaveLength(1));
 expect(f.updates()[0]![0].body).toEqual({ expectedHeads: [{ repositoryId: "acme/payments", number: 42, headSha: other }] });
});

it("an old Code's unknown route is said in its words, as an alert", async () => {
 setup({ branch: [LINE] }, async () => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Merging from Rovara isn't available on this Rovara yet. Merge the pull request on GitHub." } } }));
 fireEvent.click(await screen.findByRole("button", { name: "Update now" }));
 expect((await screen.findByRole("alert")).textContent).toContain("isn't available on this Rovara yet");
});

it("the task's spending stop is shown in Code's words, as an alert", async () => {
 const budget = "This task has used its AI budget ($5.00). Raise the limit, or close the task.";
 setup({ branch: [LINE] }, async () => ({ status: 402, body: { error: { code: "BUDGET_EXCEEDED", message: budget } } }));
 fireEvent.click(await screen.findByRole("button", { name: "Update now" }));
 expect((await screen.findByRole("alert")).textContent).toBe(budget);
});

it("a lost answer is never said to have changed nothing", async () => {
 setup({ branch: [LINE] }, async () => { throw new Error("socket closed"); });
 fireEvent.click(await screen.findByRole("button", { name: "Update now" }));
 expect((await screen.findByRole("alert")).textContent).toBe("Rovara couldn't confirm that. Reload this page and check before trying again.");
});

it("a line of Code's own text is shown as plain text, never as markup", async () => {
 setup({ branch: [{ ...LINE, text: "Conflicts with main in 1 file. Needs you: a b.ts.", updateNow: false }] });
 expect(await screen.findByText("Conflicts with main in 1 file. Needs you: a b.ts.")).toBeTruthy();
});
