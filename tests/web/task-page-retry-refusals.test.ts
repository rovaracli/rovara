// @vitest-environment jsdom
// W-STOP (G1206-284): Retry answers. Each refusal Code gives for a retry with nothing to start is said in its own sentence and releases the press; an accepted retry says "Retrying planning…" at once; a failure Cloud cannot
// prove stays unconfirmed, as before.
import { expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionControls } from "../../packages/ui/src/screens/session/SessionControls.js";
import { TaskPageBoundary } from "../../packages/ui/src/screens/session/task-page-policy.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { RETRY_REFUSAL_WORDS } from "../../packages/ui/src/safe-action.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
const base = workspaceFixture(), id = base.sessionId;
type Answer = { status: number; body: unknown };
function mount(answer: Answer, stage = "PLAN") {
 const view = () => workspaceFixture({ status: "needs_person", you: { ...base.you, actions: ["retry"] } }, { status: "RUNNING", workflow: { ...workspaceWorkflow(), stage, state: "BLOCKED", revision: 16, blockReason: "The planner could not finish." } });
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.method === "GET") return { status: 200, body: { session: view() } };
  return answer;
 });
 const query = createQueryClient();query.setQueryData(["session", id], view());
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { children: h(TaskPageBoundary, { children: h(SessionControls, { id, agent: "Agent", actions: ["retry"], following: false, onChanged: async () => undefined }) }) }) }) }));
 return { f, posts: () => f.request.mock.calls.filter(([r]) => r.method === "POST"), close() { ui.unmount();query.clear(); } };
}
const press = async () => { const retry = await screen.findByRole<HTMLButtonElement>("button", { name: "Retry the step" });await waitFor(() => expect(retry.disabled).toBe(false));fireEvent.click(retry); };

for (const words of RETRY_REFUSAL_WORDS) it(`says Code's sentence and releases the press: ${words.slice(0, 50)}`, async () => {
 const s = mount({ status: 400, body: { error: { code: "CONFIG_INVALID", message: words } } });
 try {
  await press();
  await screen.findByText(words);
  expect(screen.queryByText(/didn't confirm/)).toBeNull();
  await waitFor(() => expect(screen.getByRole<HTMLButtonElement>("button", { name: "Retry the step" }).disabled).toBe(false));
  expect(s.posts()).toHaveLength(1);
 } finally { s.close(); }
});

it("a refusal that is not one of Code's fixed sentences stays unconfirmed and locks the press", async () => {
 const s = mount({ status: 502, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara didn't confirm this retry. Check the task before retrying again." } } });
 try {
  await press();
  await screen.findByText(/Rovara didn't confirm this yet/);
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Retry the step" }).disabled).toBe(true);
 } finally { s.close(); }
});

for (const [stage, words] of [["PLAN", "Retrying planning…"], ["IMPLEMENT", "Retrying the coding…"], ["VERIFY", "Running the checks again…"], ["PLAN_REVIEW", "Retrying the step…"]] as const) it(`an accepted ${stage} retry says "${words}" at once`, async () => {
 const s = mount({ status: 200, body: { session: workspaceFixture({ status: "running" }, { status: "RUNNING", workflow: { ...workspaceWorkflow(), stage, state: "RUNNING", revision: 17 } }) } }, stage);
 try {
  await press();
  expect((await screen.findByText(words)).getAttribute("role") ?? "status").toBe("status");
  expect(s.posts()).toHaveLength(1);
 } finally { s.close(); }
});
