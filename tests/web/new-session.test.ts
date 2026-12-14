// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { AGENT_FIXTURE_ID } from "./support/agent-fixture.js";
import { renderAgents } from "./support/agent-render.js";
import { taskFixture } from "./support/session-fixture.js";

const sessionId = "ses_bbbbbbbbbbbbbbbbbbbb";
const route = "/app/sessions/new?project=payments";
const customWorkflowRoute = route + "&agent=" + AGENT_FIXTURE_ID;
const starts = (view: ReturnType<typeof renderAgents>) => view.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST" && !request.path.endsWith("/code/suggest") && !request.path.endsWith("/start-preview"));
// A Rovara with no classifier set up: the first press of a Rovara Code start asks, hears "unavailable", and starts as it always did.
const NO_CLASSIFIER = { status: 200, body: { kind: "unknown", classifier: "unavailable", pick: "answer" } };
const asking = (reply: (request: ApiRequest) => Promise<ApiResponse>) => async (request: ApiRequest): Promise<ApiResponse> => request.path.endsWith("/code/suggest") ? NO_CLASSIFIER : request.path.endsWith("/start-preview") ? { status: 200, body: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", project: "payments", kind: "disabled" } } : reply(request);

function enterRequest(text: string) {
 fireEvent.change(screen.getByRole("textbox", { name: /^What should/u }), { target: { value: text } });
 return screen.getByRole("button", { name: "Start" });
}

it("defaults to the current project and Rovara Code, with no machine choice", async () => {
 const f = renderAgents({ path: route, reply: asking(async () => ({ status: 202, body: { task: taskFixture({ sessionId }), sessionId } })) });
 const navigate = vi.spyOn(f.host, "navigate");
 const workflow = await screen.findByRole("combobox", { name: "Workflow: Rovara" });
 expect(workflow.textContent).toBe("Rovara");
 expect(screen.getByRole("combobox", { name: "Project: payments" })).toBeTruthy();
 expect(screen.queryByRole("combobox", { name: /^Machine/u })).toBeNull();
 expect(screen.queryByRole("dialog")).toBeNull();
 fireEvent.click(enterRequest("Fix the duplicate refunds"));
 await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + sessionId));
 expect(starts(f)).toMatchObject([{ path: "/v1/app/projects/payments/code", body: { input: { text: "Fix the duplicate refunds" } } }]);
 f.close();
});

it("sends the selected workflow only once while its start is in flight", async () => {
 let finish: (response: ApiResponse) => void = () => undefined;
 const f = renderAgents({ path: customWorkflowRoute, reply: asking(async () => new Promise<ApiResponse>(resolve => { finish = resolve; })) });
 const navigate = vi.spyOn(f.host, "navigate");
 await screen.findByRole("textbox", { name: "What should Payments Expert do?" });
 const start = enterRequest("Investigate the duplicate refund");
 fireEvent.click(start);fireEvent.click(start);
 expect(starts(f)).toMatchObject([{ path: "/v1/app/agents/" + AGENT_FIXTURE_ID + "/runs",
  body: { project: "payments", input: { text: "Investigate the duplicate refund" }, requestId: expect.stringMatching(/^[0-9a-f-]{36}$/u) as unknown } }]);
 expect(screen.getByRole("combobox", { name: "Project: payments" })).toHaveProperty("disabled", true);
 expect(navigate).not.toHaveBeenCalled();
 finish({ status: 202, body: { task: taskFixture({ sessionId }) } });
 await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + sessionId));
 f.close();
});

it("keeps the draft and request identity when a start is refused and retried", async () => {
 const reply = vi.fn(async () => ({ status: 403, body: { error: { code: "BUDGET_EXHAUSTED", message: "The project has reached its monthly budget." } } }));
 const f = renderAgents({ path: customWorkflowRoute, reply: asking(reply) });
 const input = await screen.findByRole("textbox", { name: "What should Payments Expert do?" });
 fireEvent.click(enterRequest("Investigate refunds"));
 await screen.findByText("The project has reached its monthly budget.");
 expect(input).toHaveProperty("value", "Investigate refunds");
 fireEvent.click(screen.getByRole("button", { name: "Start" }));
 await waitFor(() => expect(reply).toHaveBeenCalledTimes(2));
 const [first, second] = starts(f);
 expect(first?.body).toEqual(second?.body);
 f.close();
});

it("requires a nonblank request within the character limit", async () => {
 const f = renderAgents({ path: customWorkflowRoute });
 await screen.findByRole("textbox", { name: "What should Payments Expert do?" });
 for (const text of ["", "    ", "x".repeat(4001)]) {
  const start = enterRequest(text);
  expect(start).toHaveProperty("disabled", true);
  fireEvent.click(start);
 }
 expect(starts(f)).toHaveLength(0);
 f.close();
});

it("waits for a project with permission before offering to start: a refused project read takes Start away, even when the sidebar still lists a role", async () => {
 const f = renderAgents({ path: route, overview: () => ({ status: 403, body: { error: { code: "FORBIDDEN", message: "Project access ended." } } }) });
 await screen.findByText("You can't start work on this project. Choose another project.");
 expect(screen.queryByText("Couldn't check whether you can start work on this project.")).toBeNull();
 expect(enterRequest("Read the project")).toHaveProperty("disabled", true);
 expect(starts(f)).toHaveLength(0);
 f.close();
});

it("offers Work when a legacy accepted response has no session ID", async () => {
 const f = renderAgents({ path: customWorkflowRoute, reply: asking(async () => ({ status: 202, body: { task: taskFixture() } })) });
 await screen.findByRole("textbox", { name: "What should Payments Expert do?" });
 fireEvent.click(enterRequest("Investigate refunds"));
 expect((await screen.findByRole("link", { name: "Open Tasks" })).getAttribute("href")).toBe("/app/live");
 expect(screen.getByRole("button", { name: "Start" })).toHaveProperty("disabled", true);
 f.close();
});
