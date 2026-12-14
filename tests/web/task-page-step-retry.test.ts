// @vitest-environment jsdom
import { expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionControls } from "../../packages/ui/src/screens/session/SessionControls.js";
import { TaskPageBoundary } from "../../packages/ui/src/screens/session/task-page-policy.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { sessionScope } from "../../packages/ui/src/api/session-safety.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
const base = workspaceFixture(), id = base.sessionId;
function mount(mode = "unknown", workflowStage = "PLAN") {
 let revision = 16, allowed = true, refusal = false, stage = workflowStage, state = "BLOCKED";
 const view = () => workspaceFixture({ status: "needs_person", you: { ...base.you, actions: allowed ? ["retry"] : [] } }, { status: "FAILED", workflow: { ...workspaceWorkflow(), stage, state, revision, blockReason: "The planner could not finish." } });
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.method === "GET") return refusal ? { status: 403, body: { error: { code: "FORBIDDEN", message: "Task access ended" } } } : { status: 200, body: { session: view() } };
  if (mode === "done") return { status: 200, body: { session: view() } };
  if (mode === "config") return { status: 400, body: { error: { code: "CONFIG_INVALID", message: "choose checks that are approved for this project" } } };
  if (mode === "budget") return { status: 402, body: { error: { code: "BUDGET_EXCEEDED", message: "This task has used its run limit, so Rovara will not start more work on it. Start a new task." } } };
  return { status: 503, body: { error: { code: "UPSTREAM", message: "Result unknown" } } };
 });
 const query = createQueryClient();query.setQueryData(["session", id], view());
 const tree = () => h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { children: h(TaskPageBoundary, { children: h(SessionControls, { id, agent: "Agent", actions: ["retry"], following: false, onChanged: async () => undefined }) }) }) }) });
 let ui = renderUi(tree());
 return { f, query, drift() { revision++; }, deny() { allowed = false; }, refuse() { refusal = true; }, observe(nextRevision: number, nextState: string, nextAllowed: boolean) { revision = nextRevision;state = nextState;allowed = nextAllowed; }, settle() { revision++;stage = "PLAN";state = "RUNNING";allowed = false; }, remount() { ui.unmount();query.clear();query.setQueryData(["session", id], view());ui = renderUi(tree()); }, posts: () => f.request.mock.calls.filter(([r]) => r.method === "POST"), close() { ui.unmount();query.clear(); } };
}
it("blocked PLAN Retry uses one guarded send with the displayed revision and no invented candidate", async () => {
 const s = mount("done");try {
  const retry = await screen.findByRole<HTMLButtonElement>("button", { name: "Retry the step" });await waitFor(() => expect(retry.disabled).toBe(false));fireEvent.click(retry);fireEvent.click(retry);
  await waitFor(() => expect(s.posts()).toHaveLength(1));expect(s.posts()[0]![0]).toMatchObject({ path: `/v1/app/sessions/${id}/retry`, retry: "never", body: { expectedRevision: 16 } });
  expect(Object.keys(s.posts()[0]![0].body as object).sort()).toEqual(["expectedRevision", "requestId"]);
 } finally { s.close(); }
});
it("a pre-run budget refusal shows Code's words and clears only that pending Retry", async () => {
 const s = mount("budget");try {
  const retry = await screen.findByRole<HTMLButtonElement>("button", { name: "Retry the step" });await waitFor(() => expect(retry.disabled).toBe(false));fireEvent.click(retry);
  await screen.findByText("This task has used its run limit, so Rovara will not start more work on it. Start a new task.");
  expect(screen.queryByText(/didn't confirm/)).toBeNull();expect(s.posts()).toHaveLength(1);
  const me = meFixture(), scope = sessionScope({ companyId: me.org.orgId, personId: me.developer.id }, "retry:" + id);
  expect(s.f.storage.get(scope + ":request")).toBe("null");s.remount();
  await screen.findByRole("button", { name: "Retry the step" });expect(screen.queryByText(/didn't confirm/)).toBeNull();expect(s.posts()).toHaveLength(1);
 } finally { s.close(); }
});
for (const mode of ["stale", "denied", "refused"]) it(`a ${mode} authority reread sends nothing`, async () => {
 const s = mount();try {
  const retry = await screen.findByRole<HTMLButtonElement>("button", { name: "Retry the step" });await waitFor(() => expect(retry.disabled).toBe(false));
  if (mode === "stale") s.drift();else if (mode === "denied") s.deny();else s.refuse();fireEvent.click(retry);
  await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/changed|available|access ended/i));expect(s.posts()).toHaveLength(0);
  s.remount();await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });expect(s.posts()).toHaveLength(0);
 } finally { s.close(); }
});
it("unknown Retry survives reload; three Checks reveal DEC285 and a changed workflow can settle it", async () => {
 const s = mount();try {
  const retry = await screen.findByRole<HTMLButtonElement>("button", { name: "Retry the step" });await waitFor(() => expect(retry.disabled).toBe(false));fireEvent.click(retry);
  await screen.findByText(/Rovara didn't confirm this yet/);expect(screen.queryByText("Result unknown")).toBeNull();const me = meFixture(), scope = sessionScope({ companyId: me.org.orgId, personId: me.developer.id }, "retry:" + id), frozen = s.f.storage.get(scope + ":request");expect(frozen).toContain('"expectedRevision":16');
  s.remount();await screen.findByText(/Rovara didn't confirm this yet/);expect(screen.getByRole<HTMLButtonElement>("button", { name: "Retry the step" }).disabled).toBe(true);
  for (let n = 0; n < 3; n++) { fireEvent.click(screen.getByRole("button", { name: "Check" }));await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); }); }
  await screen.findByRole("link", { name: "Open the task to check" });expect(s.posts()).toHaveLength(1);expect(s.f.storage.get(scope + ":request")).toBe(frozen);
  s.settle();fireEvent.click(screen.getByRole("button", { name: "Check" }));await waitFor(() => expect(s.f.storage.get(scope + ":request")).toBe("null"));expect(s.posts()).toHaveLength(1);
 } finally { s.close(); }
});

for (const [revision, state, offered] of [[16, "RUNNING", false], [17, "BLOCKED", false], [17, "RUNNING", true]] as const) it(`Check cannot release an uncertain Retry on incomplete outcome evidence: ${revision}/${state}/${offered}`, async () => {
 const s = mount();try {
  const retry = await screen.findByRole<HTMLButtonElement>("button", { name: "Retry the step" });await waitFor(() => expect(retry.disabled).toBe(false));fireEvent.click(retry);await screen.findByText(/Rovara didn't confirm this yet/);
  const me = meFixture(), scope = sessionScope({ companyId: me.org.orgId, personId: me.developer.id }, "retry:" + id), frozen = s.f.storage.get(scope + ":request");
  s.observe(revision, state, offered);fireEvent.click(screen.getByRole("button", { name: "Check" }));await screen.findByText("Rovara still hasn't confirmed this. Check again before trying another action.");
  expect(s.f.storage.get(scope + ":request")).toBe(frozen);expect(s.posts()).toHaveLength(1);
 } finally { s.close(); }
});

it("a BLOCKED review without a served candidate stays held on the one review Retry", async () => {
 const s = mount("unknown", "REVIEW");try {
  const retry = await screen.findByRole<HTMLButtonElement>("button", { name: "Retry" });expect(retry.disabled).toBe(true);fireEvent.click(retry);expect(s.posts()).toHaveLength(0);expect(screen.queryByRole("button", { name: "Retry the step" })).toBeNull();
 } finally { s.close(); }
});

it("N3 the served final configuration refusal shows Code's words and releases only that Retry", async () => {
 const s = mount("config");try {
  const retry = await screen.findByRole<HTMLButtonElement>("button", { name: "Retry the step" });await waitFor(() => expect(retry.disabled).toBe(false));fireEvent.click(retry);
  await screen.findByText("choose checks that are approved for this project");
  expect(screen.queryByText(/didn't confirm/)).toBeNull();expect(s.posts()).toHaveLength(1);
  const me = meFixture(), scope = sessionScope({ companyId: me.org.orgId, personId: me.developer.id }, "retry:" + id);
  expect(s.f.storage.get(scope + ":request")).toBe("null");
 } finally { s.close(); }
});
