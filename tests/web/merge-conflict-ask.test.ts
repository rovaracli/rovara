// @vitest-environment jsdom
// MARK-READY round 2 (owner 2026-11-30): where Rovara asked before changing a conflicting branch (it is set to suggest), the Merge card says it plainly and carries one button, "Fix conflict".
// The button is the existing Retry of the task: bound to the revision shown, one request id, person-pressed. Any other block, and any other state of the task, shows no button.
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
const ASK = "This pull request conflicts with develop. Fix it?";
const readiness = { mayMerge: true, ready: false, message: ASK, heads: [{ repositoryId: "acme/payments", number: 42, headSha: sha }], pullRequests: [{ repositoryId: "acme/payments", number: 42 }], risk: "low" };

function setup(workflow: Record<string, unknown>, message = ASK, retry?: () => Promise<{ status: number; body: unknown }>) {
 localStorage.clear();
 function session() {
  const candidate = createCandidateManifest([{ repositoryId: "payments", commitSha: "c".repeat(40), treeSha: "d".repeat(40), baseCommitSha: "e".repeat(40) }]);
  const base = { ...workspaceWorkflow(), stage: "WAIT_FOR_MERGE", state: "BLOCKED", revision: 9, candidate, verification: { candidateDigest: candidate.digest, producer: "check-runner", environmentId: "fixture-worker", recordedAt: "2026-10-23T12:00:00.000Z", results: [{ checkId: "unit", status: "PASS" }] },
   reviews: (["CRITIC", "SECURITY"] as const).map((role, index) => ({ operationId: `7777777${String(index)}-7777-4777-8777-777777777777`, candidateDigest: candidate.digest, role, provider: "fixture", version: "1", status: "PASS", findings: [], readOnly: true, recordedAt: "2026-10-23T12:00:00.000Z" })),
   pullRequests: [{ repositoryId: "payments", number: 42, url: "https://github.com/acme/payments/pull/42", headSha: sha, candidateDigest: candidate.digest, required: true, state: "OPEN" }], pullRequestUpdatedAt: "2026-10-23T12:00:00.000Z" };
  return SessionViewReaderSchema.parse(workspaceFixture({ sessionId: id }, { status: "SUCCEEDED", workflow: { ...base, ...workflow }, pullRequests: [{ repository: "acme/payments", number: 42, url: "https://github.com/acme/payments/pull/42", state: "open" }] }));
 }
 const f = fakeHost(async request => {
  if (request.path === "/v1/app/me") return { status: 200, body: { developer: { id: person, name: "Ana", orgRole: "owner" }, org: { orgId: org, name: "Acme", plan: "team" }, identities: [] } };
  if (request.path.endsWith("/retry") && request.method === "POST") return retry === undefined ? { status: 200, body: { session: session() } } : retry();
  if (request.path.endsWith("/merge")) return { status: 200, body: { ...readiness, message } };
  return { status: 200, body: { session: session() } };
 });
 const query = createQueryClient();
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MergeSection, { sessionId: id, task: workspaceTask(session())! }) }) }));
 return { ...f, retries: () => f.request.mock.calls.filter(([request]) => request.path.endsWith("/retry") && request.method === "POST") };
}
afterEach(() => { vi.useRealTimers();vi.restoreAllMocks();localStorage.clear();cleanup(); });

it("says the conflict plainly and presses Retry, bound to the revision shown, once", async () => {
 const f = setup({ blockReason: ASK });
 expect(await screen.findByText(ASK)).toBeTruthy();
 const button = await screen.findByRole("button", { name: "Fix conflict" });
 fireEvent.click(button);
 await waitFor(() => expect(f.retries()).toHaveLength(1));
 const [request] = f.retries()[0]!;
 expect(request.path).toBe(`/v1/app/sessions/${id}/retry`);
 expect(request.body).toMatchObject({ expectedRevision: 9 });
 expect(typeof (request.body as { requestId: unknown }).requestId).toBe("string");
 expect(await screen.findByText(/Asked Rovara to go ahead/u)).toBeTruthy();
});

it("a refusal from Code is shown in its words and nothing else happens", async () => {
 const f = setup({ blockReason: ASK }, ASK, async () => ({ status: 409, body: { error: { code: "CONFLICT", message: "This step changed since you read it. Read the task again." } } }));
 fireEvent.click(await screen.findByRole("button", { name: "Fix conflict" }));
 expect(await screen.findByText("This step changed since you read it. Read the task again.")).toBeTruthy();
 expect(f.retries()).toHaveLength(1);
});

it("the words an earlier Rovara wrote for the same ask still carry the button", async () => {
 setup({ blockReason: "The branch conflicts with develop. Rovara is set to suggest, so it won't change the branch on its own. Retry to let it resolve the conflict, or update the branch on GitHub." });
 expect(await screen.findByRole("button", { name: "Fix conflict" })).toBeTruthy();
});

it("a merge of the base that failed twice offers one more try; the blocks that are a person's to resolve on GitHub offer nothing", async () => {
 setup({ blockReason: "Rovara couldn't bring the branch up to date: the merge did not go through. Update it on GitHub." }, "Rovara couldn't bring the branch up to date: the merge did not go through. Update it on GitHub.");
 expect(await screen.findByRole("button", { name: "Update the branch again" })).toBeTruthy();
 cleanup();
 for (const reason of ["The branch still conflicts with develop after 3 tries. Resolve it on GitHub or close the task.", "The base branch changed CI workflow files, which Rovara can't push. Update the branch on GitHub."]) {
  const f = setup({ blockReason: reason }, reason);
  expect(await screen.findByText(reason)).toBeTruthy();
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
  expect(screen.queryByTestId("merge-ask")).toBeNull();
  expect(f.retries()).toHaveLength(0);
  cleanup();
 }
});

it("no button while the task is not blocked at the merge wait", async () => {
 const f = setup({ state: "WAITING", blockReason: undefined }, "The branch conflicts with develop. I'm resolving it.");
 expect(await screen.findByText("The branch conflicts with develop. I'm resolving it.")).toBeTruthy();
 await act(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
 expect(screen.queryByTestId("merge-ask")).toBeNull();
 expect(f.retries()).toHaveLength(0);
});
