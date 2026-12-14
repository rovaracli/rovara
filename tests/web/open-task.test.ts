// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { OpenTaskScreen } from "../../packages/ui/src/screens/session/OpenTaskScreen.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { fakeHost } from "./support/fake-host.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";

const TASK = "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", SESSION = "ses_aaaaaaaaaaaaaaaaaaaa";
function setUp(reply: (request: ApiRequest) => Promise<ApiResponse>, entry = "/t/" + TASK) {
 const f = fakeHost(reply), navigate = vi.spyOn(f.host, "navigate"), router = createMemoryRouter([{ path: "/t/:taskId", element: h(OpenTaskScreen, {}) }], { initialEntries: [entry] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(RouterProvider, { router }) }));
 return { ...f, navigate, close() { ui.unmount();router.dispose(); } };
}

it("asks Cloud to open the task by its id (one POST, no body) and goes to the session it answers", async () => {
 const f = setUp(async () => ({ status: 200, body: { sessionId: SESSION, sessionUrl: "https://cell.example/s/" + SESSION } }));
 await waitFor(() => expect(f.navigate).toHaveBeenCalledWith("/s/" + SESSION));
 expect(f.request).toHaveBeenCalledTimes(1);
 expect(f.request.mock.calls[0]![0]).toMatchObject({ method: "POST", path: "/v1/app/tasks/" + TASK + "/open" });
 expect(f.request.mock.calls[0]![0].body).toBeUndefined();
 f.close();
});

it("keeps the decision card the link names, and nothing else of the address", async () => {
 const f = setUp(async () => ({ status: 200, body: { sessionId: SESSION, sessionUrl: "https://cell.example/s/" + SESSION } }), "/t/" + TASK + "?decision=approve_plan%3A1fb4970d-945e-470a-bbae-21f0ab9bcdfd&x=1");
 await waitFor(() => expect(f.navigate).toHaveBeenCalledWith("/s/" + SESSION + "?decision=approve_plan%3A1fb4970d-945e-470a-bbae-21f0ab9bcdfd"));
 f.close();
 const bad = setUp(async () => ({ status: 200, body: { sessionId: SESSION, sessionUrl: "https://cell.example/s/" + SESSION } }), "/t/" + TASK + "?decision=" + encodeURIComponent("<script>"));
 await waitFor(() => expect(bad.navigate).toHaveBeenCalledWith("/s/" + SESSION));
 bad.close();
});

it("a refusal, a missing task and an unreadable answer all read as not found, and nothing is opened", async () => {
 for (const reply of [
  async () => ({ status: 404, body: { error: { code: "SESSION_NOT_FOUND", message: "That session doesn't exist, or you can't see it." } } }),
  async () => ({ status: 200, body: { sessionId: "ses_short", sessionUrl: "x" } }),
 ] as Array<(request: ApiRequest) => Promise<ApiResponse>>) {
  const f = setUp(reply);
  expect(await screen.findByTestId("not-found")).toBeTruthy();
  expect(f.navigate).not.toHaveBeenCalled();
  f.close();
 }
});

// 12-12: an older page address that names the task itself (`/app/sessions/<taskId>`, the sidebar's link for a task with no session yet) opens the task's session on the task page, never the old details page.
it("an address of the task itself opens the task's session, as /t/<task> does; the old details page is gone (its &legacy=1 link opens the task page, tests/web/inbox-redirects-1213.test.ts)", async () => {
 const { SessionStreamScreen } = await import("../../packages/ui/src/screens/session/stream/SessionStreamScreen.js");
 const f = fakeHost(async () => ({ status: 200, body: { sessionId: SESSION, sessionUrl: "https://cell.example/s/" + SESSION } })), navigate = vi.spyOn(f.host, "navigate");
 const router = createMemoryRouter([{ path: "/app/sessions/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/app/sessions/" + TASK] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(RouterProvider, { router }) }));
 await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + SESSION));
 expect(f.request.mock.calls.map(([request]) => request.method + " " + request.path)).toEqual(["POST /v1/app/tasks/" + TASK + "/open"]);
 expect(screen.queryByTestId("task-page")).toBeNull();
 ui.unmount();router.dispose();
 // Anything that is neither a session nor a task reads as not found.
 const other = createMemoryRouter([{ path: "/app/sessions/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/app/sessions/not-a-task"] });
 const second = renderUi(h(AppHostProvider, { host: fakeHost().host, children: h(RouterProvider, { router: other }) }));
 await screen.findByTestId("not-found");
 second.unmount();other.dispose();
});
