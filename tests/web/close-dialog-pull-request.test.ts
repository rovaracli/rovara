// @vitest-environment jsdom
// The Close dialog's "Also close its pull request" box: shown only when Code's preview listed an open pull request Rovara opened for the task, ticked by default,
// and sent to Code only then. An older Code lists none, so the dialog and its sends are exactly what they were.
import { afterEach, expect, it, vi } from "vitest";
import { createElement as h } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { CloseTaskDialog, PR_CHECK_WORDS } from "../../packages/ui/src/screens/session/CloseTaskDialog.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { sessionFixture, SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { closePreview } from "./support/task-close-preview.js";
import { pressWhenEnabled } from "./support/close-dialog.js";

const SESSION_PATH = "/v1/app/sessions/" + SESSION_FIXTURE_ID, CLEAN_DIGEST = "c".repeat(64), DISCARD_DIGEST = "d".repeat(64);
const clean = (extra: Record<string, unknown> = {}) => { const value = closePreview("close");value.preview.digest = CLEAN_DIGEST;value.preview.unpublished = [];return { ...value, ...extra }; };
const ok = (body: unknown): ApiResponse => ({ status: 200, body });
const PRS = [{ repository: "demo", number: 7, url: "https://examplehost/example/demo/pull/7" }];
const base = sessionFixture();
const withClose = (extra: Record<string, unknown> = {}) => sessionFixture({ you: { ...base.you, actions: [...base.you.actions, "close"] }, ...extra });
const BOX = "Also close its pull request (#7) if it has not changed on GitHub", DELETE = "Close and delete the machine";

function setup(options: { preview?: (action: "close" | "discard") => ApiResponse } = {}) {
 const f = fakeHost(async (request: ApiRequest) => {
  if (request.path === "/v1/app/me") return ok(meFixture());
  if (request.method === "GET" && request.path === SESSION_PATH + "/close?action=close") return options.preview?.("close") ?? ok(clean({ pullRequests: PRS }));
  if (request.method === "GET" && request.path === SESSION_PATH + "/close?action=discard") return options.preview?.("discard") ?? ok(closePreview("discard"));
  if (request.method === "GET" && request.path === SESSION_PATH) return ok({ session: withClose() });
  if (request.method === "POST" && request.path === SESSION_PATH + "/close") return ok({ session: withClose({ status: "succeeded" }), closed: true });
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "x" } } };
 });
 const query = createQueryClient(), onClosed = vi.fn();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(CloseTaskDialog, { id: SESSION_FIXTURE_ID, open: true, onOpenChange: () => undefined, onClosed }) }) }));
 return { ...f, ui, query, onClosed, posts: () => f.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST"), stop() { ui.unmount();query.clear(); } };
}
afterEach(() => { vi.useRealTimers(); });
const settle = async () => { await act(async () => { await new Promise(resolve => setTimeout(resolve, 40)); }); };

it("words: one pull request by number, several in a list", () => {
 expect(PR_CHECK_WORDS([7])).toBe("Also close its pull request (#7) if it has not changed on GitHub");
 expect(PR_CHECK_WORDS([7, 9])).toBe("Also close its pull requests (#7, #9) if they have not changed on GitHub");
});

it("shows the box ticked by default, and a press sends the bound close with closePullRequests true", async () => {
 const s = setup();
 const box = await screen.findByRole("checkbox", { name: BOX });
 expect(box.getAttribute("aria-checked")).toBe("true");
 await pressWhenEnabled(async () => await screen.findByRole("button", { name: DELETE }));
 await waitFor(() => expect(s.onClosed).toHaveBeenCalledTimes(1));
 expect(s.posts()).toHaveLength(1);
 expect(s.posts()[0]!.body).toEqual({ requestId: expect.any(String) as string, expectedPreviewDigest: CLEAN_DIGEST, closePullRequests: true });
 s.stop();
});

it("a person who unticks it closes the task alone: the field is not sent", async () => {
 const s = setup();
 fireEvent.click(await screen.findByRole("checkbox", { name: BOX }));
 await waitFor(() => expect(screen.getByRole("checkbox", { name: BOX }).getAttribute("aria-checked")).toBe("false"));
 await pressWhenEnabled(async () => await screen.findByRole("button", { name: DELETE }));
 await waitFor(() => expect(s.onClosed).toHaveBeenCalledTimes(1));
 expect(Object.keys(s.posts()[0]!.body as object).sort()).toEqual(["expectedPreviewDigest", "requestId"]);
 s.stop();
});

it("an older Code lists no pull request: no box, and the bound close is exactly what it was", async () => {
 const s = setup({ preview: () => ok(clean()) });
 await screen.findByRole("region", { name: "Close preview" });
 expect(screen.queryByRole("checkbox")).toBeNull();
 await pressWhenEnabled(async () => await screen.findByRole("button", { name: DELETE }));
 await waitFor(() => expect(s.onClosed).toHaveBeenCalledTimes(1));
 expect(Object.keys(s.posts()[0]!.body as object).sort()).toEqual(["expectedPreviewDigest", "requestId"]);
 s.stop();
});

it("on a discard the list and the box come from the close preview, and the bound discard carries the field too", async () => {
 const s = setup({ preview: action => ok(action === "close" ? (() => { const value = closePreview("close");value.preview.digest = CLEAN_DIGEST;return { ...value, pullRequests: PRS }; })() : (() => { const value = closePreview("discard");value.preview.digest = DISCARD_DIGEST;return value; })()) });
 await screen.findByRole("checkbox", { name: BOX });
 await pressWhenEnabled(async () => await screen.findByRole("button", { name: "Discard it and close" }));
 await waitFor(() => expect(s.onClosed).toHaveBeenCalledTimes(1));
 expect(s.posts()[0]!.body).toEqual({ requestId: expect.any(String) as string, expectedPreviewDigest: DISCARD_DIGEST, discard_unpublished: true, closePullRequests: true });
 s.stop();
});

it("a workspace not inspected yet still shows the box, and the first ask carries the field", async () => {
 const s = setup({ preview: () => ok({ preview: null, unavailable: "inspection_required", pullRequests: PRS }) });
 await screen.findByRole("checkbox", { name: BOX });
 await settle();
 await pressWhenEnabled(async () => await screen.findByRole("button", { name: DELETE }));
 await waitFor(() => expect(s.posts().length).toBeGreaterThan(0));
 expect(s.posts()[0]!.body).toEqual({ requestId: expect.any(String) as string, closePullRequests: true });
 s.stop();
});
