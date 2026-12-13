import { designReviewFixture, designTaskSession } from "./support/design-review-fixture.js";
// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { workspaceFixture as fixture, workspaceWorkflow as workflow } from "./support/workspace-fixture.js";
import { Workspace } from "../../packages/ui/src/screens/session/Workspace.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { chainRunViewOf } from "./support/chain-fixture.js";
import { taskFixture, SESSION_FIXTURE_ID } from "./support/session-fixture.js";
function setup(value: unknown = fixture(), hash = "", onComment = vi.fn()) {
 const session = SessionViewReaderSchema.parse(value), f = fakeHost();const router = createMemoryRouter([{ path: "*", element: h("main", {}, h("h1", {}, session.title), h(Workspace, { session: SessionViewReaderSchema.parse(session), onComment })) }], { initialEntries: ["/app/sessions/" + SESSION_FIXTURE_ID + hash] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, // The Merge section (#233) reads whether the person may merge, so the page needs a query client.
 children: h(QueryClientProvider, { client: createQueryClient(), children: h(RouterProvider, { router }) }) }));
 return { ...ui, ...f, router, onComment, close() { ui.unmount();router.dispose(); } };
}
it("shows the five supported task tabs and excludes Terminal and Preview", () => {
 const f = setup();expect(screen.getAllByRole("tab").map(tab => tab.textContent)).toEqual(["Pipeline", "Plan", "Evidence", "Changes", "Pull request"]);
 expect(screen.queryByRole("tab", { name: "Terminal" })).toBeNull();expect(screen.queryByRole("tab", { name: "Preview" })).toBeNull();f.close();
});
it("uses the URL hash and restores the chosen evidence tab on a fresh visit", async () => {
 const f = setup(fixture(), "#changes");expect(screen.getByRole("tab", { name: "Changes" }).getAttribute("aria-selected")).toBe("true");expect(screen.getByText("src/refund.ts")).toBeTruthy();
 fireEvent.mouseDown(screen.getByRole("tab", { name: "Plan" }), { button: 0, ctrlKey: false });expect(await screen.findByRole("heading", { name: "Refund investigation" })).toBeTruthy();expect(f.router.state.location.hash).toBe("#plan");f.close();
 const reloaded = setup(fixture(), "#plan");expect(screen.getByRole("tab", { name: "Plan" }).getAttribute("aria-selected")).toBe("true");reloaded.close();
});
it("keeps raw plan HTML and pageHtml out of the document", async () => {
 const task = taskFixture({ workflow: { ...workflow(), planContent: "# Inspect the plan\n\n<script>window.__pwned=1</script>\n\n<iframe src='https://foreign.example'></iframe>" } });
 const f = setup(fixture({ body: { kind: "task", task } }), "#plan");await screen.findByRole("heading", { name: "Inspect the plan" });expect(f.container.querySelector("script,iframe,img")).toBeNull();expect(document.querySelectorAll("h1")).toHaveLength(1);f.close();
});
it("offers review only to the owner while the plan is waiting", async () => {
 for (const owner of [true, false]) {
 const f = setup(fixture({ you: { level: "use", owner, following: false, actions: ["watch", "comment"] } }), "#plan");await screen.findByRole("heading", { name: "Refund investigation" });
 const review = screen.queryByRole("button", { name: "Review and approve the plan" });if (owner) { expect(review).toBeTruthy();fireEvent.click(review!);expect(f.host.openExternal).toHaveBeenCalledWith("https://cell.example/review/11111111-1111-4111-8111-111111111111/task"); } else expect(review).toBeNull();f.close();
 }
});
it("sends the owner to the session's own approval page for its plan, not to a page the app's server doesn't have", async () => {
 const confirmUrl = "https://cloud.example/v1/app/approve/plan-" + SESSION_FIXTURE_ID;
 const f = setup(fixture({ approvals: [{ approvalId: "plan-" + SESSION_FIXTURE_ID, title: "Review the plan", confirmUrl }] }), "#plan");await screen.findByRole("heading", { name: "Refund investigation" });
 fireEvent.click(screen.getByRole("button", { name: "Review and approve the plan" }));expect(f.host.openExternal).toHaveBeenCalledWith(confirmUrl);f.close();
});
it("shows the real plan estimate and its run limit without claiming checks passed", async () => {
 const f = setup(fixture(), "#plan");await screen.findByRole("heading", { name: "Refund investigation" });expect(screen.getByText("Estimated cost: about $0.50 to $1.20")).toBeTruthy();expect(screen.getByText("$2.00")).toBeTruthy();expect(screen.queryByText("Passed")).toBeNull();f.close();
});
it("shows the time to a pull request beside the cost, and says when the plan check was unavailable (staging 0.4.10, bug D)", async () => {
 const task = taskFixture({ workflow: { ...workflow(), definitionVersion: "1.1.0", critique: { status: "done", critiques: [], revisions: 0 } },
  runEstimate: { lowUsd: 0.5, highUsd: 1.2, runLimitUsd: 2, stopAtUsd: 2, basis: "default", samples: 0, minutes: { low: 20, high: 45, basis: "default", samples: 0 } } });
 const f = setup(fixture({ body: { kind: "task", task } }), "#plan");await screen.findByRole("heading", { name: "Refund investigation" });
 expect(screen.getByText("Estimated time: about 20–45 minutes to a pull request.")).toBeTruthy();
 expect(screen.getByText("Plan check unavailable: this plan was not checked by a second model.")).toBeTruthy();f.close();
 const plain = setup(fixture(), "#plan");await screen.findByRole("heading", { name: "Refund investigation" });
 expect(screen.queryByText(/Estimated time/u)).toBeNull();expect(screen.queryByText(/Plan check unavailable/u)).toBeNull();plain.close();
});
it("marks only the server's current pipeline stage", () => {
 const f = setup();const current = f.container.querySelectorAll('[aria-current="step"]');expect(current).toHaveLength(1);expect(current[0]?.textContent).toBe("Plan");expect(screen.getAllByRole("listitem").filter(item => item.closest(".rv-pipeline")).map(item => item.textContent)).toEqual(["Plan", "Build", "Proof", "Pull request"]);f.close();
});
it("shows agent-step reports as text and no Plan tab without a plan", () => {
 const task = taskFixture({ run: { state: "RUNNING", currentStep: { id: "investigate", name: "Investigate" }, steps: [{ id: "investigate", name: "Investigate", status: "running", report: "<img src=x onerror=alert(1)>" }], pendingApprovals: [] } });
 const f = setup(fixture({ body: { kind: "task", task } }));expect(screen.getAllByRole("tab").map(tab => tab.textContent)).toEqual(["Pipeline"]);expect(screen.queryByRole("tab", { name: "Plan" })).toBeNull();expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeTruthy();expect(f.container.querySelector("img")).toBeNull();f.close();
});
it("shows structured test evidence while never rendering stored HTML", () => {
 const f = setup(fixture(), "#tests");expect(screen.getByText("No executed evidence yet")).toBeTruthy();expect(screen.getByText("Refund retries have not run")).toBeTruthy();expect(screen.queryByText("Passed")).toBeNull();expect(f.container.querySelector("script")).toBeNull();f.close();
});
it("labels changed lines in words and keeps untrusted file names as text", () => {
 const f = setup(fixture(), "#changes");expect(screen.getByText("12 lines added, 3 removed")).toBeTruthy();expect(screen.getByText("src/refund.ts")).toBeTruthy();f.close();
});
it("links pull requests only to safe GitHub HTTPS URLs", () => {
 const urls = ["https://github.com/acme/payments/pull/42", "http://github.com/acme/payments/pull/42", "https://github.com.foreign.example/acme/payments/pull/42"];
 for (const url of urls) { const f = setup(fixture({ body: { kind: "task", task: taskFixture({ pullRequests: [{ repository: "acme/payments", number: 42, url, state: "open" }] }) } }), "#pull-request");// Two links for the safe URL since L4-TA5 (#212): the pull request section and the Merge section's "Merge on GitHub" list; an unsafe URL gets neither.
 const links = screen.queryAllByRole("link");expect(links).toHaveLength(url === urls[0] ? 2 : 0);for (const link of links) expect(link.getAttribute("href")).toBe(url);f.close(); }
});
it("uses only the server-provided anchor when discussing a changed file", () => {
 const anchor = { target: "change_file" as const, targetId: "acme/payments:src/refund.ts", revision: "+12-3" };
 const f = setup(fixture({ anchors: [anchor] }), "#changes");const source = screen.getByRole("button", { name: "Comment on src/refund.ts" });fireEvent.click(source);expect(f.onComment).toHaveBeenCalledExactlyOnceWith(anchor, source);f.close();
 const other = setup(fixture(), "#changes");expect(screen.queryByRole("button", { name: "Comment on src/refund.ts" })).toBeNull();other.close();
});
it("reads the actual chain contract after integration", () => {
 const f = setup(fixture({ kind: "chain", body: { kind: "chain", chain: chainRunViewOf("crn_" + "a".repeat(20)) } }));expect(screen.getByText("investigate")).toBeTruthy();expect(screen.queryByText("Hidden chain detail")).toBeNull();f.close();
});
for (const theme of ["light", "dark"] as const) it("keeps the workspace accessible in " + theme, async () => {
 const f = setup(fixture(), "#changes");document.documentElement.setAttribute("data-theme", theme);await expectNoAxeViolations(f.container);f.close();
});

it("attaches discussion only to the real plan paragraph supplied by the server", async () => {
 const anchor = { target: "plan_block" as const, targetId: "p2", revision: "v1" };
 const f = setup(fixture({ anchors: [anchor] }), "#plan");await screen.findByRole("heading", { name: "Refund investigation" });
 const source = screen.getByRole("button", { name: "Comment on plan paragraph 2" });expect(screen.getByText("Check the idempotency key.").parentElement?.contains(source)).toBe(true);fireEvent.click(source);expect(f.onComment).toHaveBeenCalledExactlyOnceWith(anchor, source);
 expect(screen.queryByRole("button", { name: "Comment on plan paragraph 1" })).toBeNull();f.close();
});
it("makes hidden direction controls visible in plan text without executing markup", async () => {
 const task = taskFixture({ workflow: { ...workflow(), planContent: "# Inspect evidence\n\nRefund\u202Epayment" } });
 const f = setup(fixture({ body: { kind: "task", task } }), "#plan");expect(await screen.findByText("Refund[U+202E]payment")).toBeTruthy();f.close();
});
it("does not turn a visible evidence anchor into permission to comment", () => {
 const anchor = { target: "change_file" as const, targetId: "acme/payments:src/refund.ts", revision: "+12-3" };
 const f = setup(fixture({ anchors: [anchor], you: { level: "view", owner: false, following: false, actions: ["watch"] } }), "#changes");
 expect(screen.queryByRole("button", { name: "Comment on src/refund.ts" })).toBeNull();f.close();
});

it("retains readable evidence for a newer workflow state without granting plan approval", async () => {
 const base = fixture();if (base.body.kind !== "task") throw new Error("Wrong fixture kind");
 const f = setup({ ...base, body: { kind: "task", task: { ...base.body.task, workflow: { ...workflow(), state: "NEW_BACKEND_STATE" } } } }, "#plan");
 await screen.findByRole("heading", { name: "Refund investigation" });expect(screen.getByText("Status unavailable")).toBeTruthy();expect(screen.queryByRole("button", { name: "Review and approve the plan" })).toBeNull();f.close();
});
it("does not offer approval while the owner's plan is still running", async () => {
 const f = setup(fixture({ body: { kind: "task", task: taskFixture({ workflow: { ...workflow(), state: "RUNNING" } }) } }), "#plan");
 await screen.findByRole("heading", { name: "Refund investigation" });expect(screen.queryByRole("button", { name: "Review and approve the plan" })).toBeNull();f.close();
});
it("qualifies old check receipts instead of treating them as verified current code", () => {
 const task = taskFixture({ workflow: { ...workflow(), verification: { candidateDigest: "b".repeat(64), producer: "check-runner", environmentId: "fixture-worker", recordedAt: "2026-10-23T12:00:00.000Z", results: [{ checkId: "unit", status: "PASS" }] } } });
 const f = setup(fixture({ body: { kind: "task", task } }), "#tests");expect(screen.getByRole("heading", { name: "Check results unavailable" })).toBeTruthy();expect(screen.getByText("These checks have not been matched to the current code.")).toBeTruthy();expect(screen.getByText("Passed")).toBeTruthy();f.close();
});
it("refuses plan attachment points whose revision doesn't match the displayed artifact", async () => {
 const f = setup(fixture({ anchors: [{ target: "plan_block", targetId: "p2", revision: "v2" }] }), "#plan");await screen.findByRole("heading", { name: "Refund investigation" });expect(screen.queryByRole("button", { name: "Comment on plan paragraph 2" })).toBeNull();f.close();
});

it("keeps approval off an implementation step waiting for a different decision", async () => {
 const task = taskFixture({ workflow: { ...workflow(), stage: "IMPLEMENT", state: "WAITING" } });const f = setup(fixture({ body: { kind: "task", task } }), "#plan");
 await screen.findByRole("heading", { name: "Refund investigation" });expect(screen.queryByRole("button", { name: "Review and approve the plan" })).toBeNull();f.close();
});
it("never reuses a different file's authoritative anchor", () => {
 const f = setup(fixture({ anchors: [{ target: "change_file", targetId: "acme/payments:README.md", revision: "+12-3" }] }), "#changes");expect(screen.queryByRole("button", { name: "Comment on src/refund.ts" })).toBeNull();f.close();
});
it("does not confuse a plan paragraph id with an identically named recipe step", () => {
 const task = taskFixture({ run: { state: "RUNNING", steps: [{ id: "p2", name: "Inspect", status: "running" }], pendingApprovals: [] } });
 const f = setup(fixture({ body: { kind: "task", task }, anchors: [{ target: "plan_block", targetId: "p2", revision: "v1" }] }));expect(screen.queryByRole("button", { name: "Comment on Inspect" })).toBeNull();f.close();
});
it("keeps a multiline paragraph together when attaching its actual id", async () => {
 const task = taskFixture({ workflow: { ...workflow(), planContent: "# Refund investigation\n\nCheck the key.\nThen inspect the retry." } });
 const f = setup(fixture({ body: { kind: "task", task }, anchors: [{ target: "plan_block", targetId: "p2", revision: "v1" }] }), "#plan");await screen.findByRole("heading", { name: "Refund investigation" });
 const source = screen.getByRole("button", { name: "Comment on plan paragraph 2" });expect(source.closest(".rv-annotated-block")?.textContent).toContain("Then inspect the retry.");f.close();
});
const noCodeWorkflow = (extra: Record<string, unknown> = {}) => ({ ...workflow(), stage: "IMPLEMENT", state: "BLOCKED", blockReason: "No code changes were needed, so no tests were run and no pull request was opened. Close the task, or ask for a change.", ...extra });
it("shows what the agent found when a coding run needed no code change: the findings first, the commands with their output, then the last line, as plain text", () => {
 const noChangeFindings = { commands: [{ command: "grep -rn retry src", output: "src/a.ts:4: <img src=x onerror=alert(1)>" }, { command: "npm test", output: "12 passed", failed: true }], omitted: 2, conclusion: "We use retry in one file. <script>window.__pwned=1</script>" };
 const f = setup(fixture({ body: { kind: "task", task: taskFixture({ workflow: noCodeWorkflow({ noChangeFindings }) }) } }));
 expect(screen.getByText("No code changes were needed. Here's what I found: We use retry in one file. <script>window.__pwned=1</script>")).toBeTruthy();
 expect(screen.getByRole("heading", { name: "Commands I ran:" })).toBeTruthy();
 expect(screen.getByText("grep -rn retry src")).toBeTruthy();expect(screen.getByText("src/a.ts:4: <img src=x onerror=alert(1)>")).toBeTruthy();
 expect(screen.getByText("2 earlier commands are not listed.")).toBeTruthy();expect(screen.getByText(/\(it failed\)/u)).toBeTruthy();
 // A task with no Slack thread starts a new request for a change.
 expect(screen.getByText("No tests were run and no pull request was opened. To change something, start a new request describing it; otherwise close the task.")).toBeTruthy();
 expect(f.container.querySelector("script,img,iframe")).toBeNull();expect(f.container.textContent).not.toMatch(/checks passed|verified|nothing was checked/iu);f.close();
 const threaded = setup(fixture({ body: { kind: "task", task: taskFixture({ share: { mode: "view", channelId: "C0123456789", sharedReason: "requested", threadUrl: "https://acme.slack.com/archives/C0123456789/p1760000000000100" }, workflow: noCodeWorkflow({ noChangeFindings }) }) } }));
 expect(screen.getByText("No tests were run and no pull request was opened. To change something, reply here and choose Retry coding; otherwise close the task.")).toBeTruthy();threaded.close();
 // A share with no thread yet (the start message is not posted) reads as no thread, as the task page does.
 const unposted = setup(fixture({ body: { kind: "task", task: taskFixture({ share: { mode: "view", channelId: "C0123456789", sharedReason: "requested" }, workflow: noCodeWorkflow({ noChangeFindings }) }) } }));
 expect(screen.getByText("No tests were run and no pull request was opened. To change something, start a new request describing it; otherwise close the task.")).toBeTruthy();unposted.close();
});
it("says the agent wrote no conclusion when the findings have none, and only that no change was needed when an older worker sent none, and nothing on another stop", () => {
 const none = setup(fixture({ body: { kind: "task", task: taskFixture({ workflow: noCodeWorkflow({ noChangeFindings: { commands: [{ command: "ls src" }] } }) }) } }));
 expect(screen.getByText("No code changes were needed. The agent didn't write a conclusion; see what it ran below.")).toBeTruthy();none.close();
 const older = setup(fixture({ body: { kind: "task", task: taskFixture({ workflow: noCodeWorkflow() }) } }));
 expect(screen.getByText("No code changes were needed.")).toBeTruthy();expect(screen.queryByText(/didn't write a conclusion/u)).toBeNull();older.close();
 const other = setup(fixture({ body: { kind: "task", task: taskFixture({ workflow: noCodeWorkflow({ blockReason: "Coding stopped before it finished.", noChangeFindings: { commands: [], conclusion: "left over" } }) }) } }));
 expect(screen.queryByText(/left over/u)).toBeNull();expect(screen.queryByText("No code changes were needed.")).toBeNull();other.close();
});

it("shows no plan figures to a reader or co-owner when Code omitted the estimate", async () => {
 for (const coOwner of [false, true]) {
  const base = fixture(); if (base.body.kind !== "task") throw new Error("Wrong fixture kind");
  const task = { ...base.body.task }; delete task.runEstimate;
  const f = setup(fixture({ body: { kind: "task", task }, you: { level: "view", owner: false, following: false, actions: ["watch"], ...(coOwner ? { coOwner: true } : {}) } }), "#plan");
  await screen.findByRole("heading", { name: "Refund investigation" });
  expect(f.container.textContent).not.toContain("$");
  expect(f.container.textContent).not.toContain("Estimated cost");
  expect(f.container.textContent).not.toContain("Task limit");
  f.close();
 }
});

it("a reader or co-owner can read a FULL task's design tab after the server withholds its money", async () => {
 const review = designReviewFixture({ approvals: [{ kind: "raise_cap", by: { actorId: "owner" }, at: "2026-11-03T10:00:00.000Z", fromUsd: 9.73, capUsd: 18.61 }] });
 const strip = (value: unknown): unknown => Array.isArray(value) ? value.map(strip) : value !== null && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([key]) => !key.endsWith("Usd")).map(([key, field]) => [key, strip(field)])) : value;
 for (const level of ["view", "edit"]) {
  const raw = designTaskSession(review);
  if (raw.body.kind !== "task") throw new Error("task fixture");
  const session = { ...raw, you: { ...raw.you, owner: false, level }, cost: { payer: raw.cost.payer }, body: { kind: "task", task: { ...raw.body.task, runEstimate: undefined, workflow: { ...raw.body.task.workflow, designReview: strip(review) } } } };
  const f = setup(session, "#design");
  expect(await screen.findByRole("tab", { name: "Design" })).toBeTruthy();
  expect(f.container.textContent).not.toContain("$");
  expect(f.container.textContent).toContain("A person raised the limit.");
  expect(f.container.textContent).toContain("Comprehension reviewer");
  f.close();
 }
});
