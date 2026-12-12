// @vitest-environment jsdom
// The stream asked for the same things far too often (782 /v1/web requests in 12 minutes in one tab). While the live connection is up a missed notice is rare, so the page asks less
// often for new lines; with no live connection it asks as before. The task and what waits on a person are asked for at the same pace whatever the connection says (a live connection can be up and silent).
// A watching page also asks who you are less often.
import { createElement } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { nextWait, SESSION_ACTIVITY_LIVE_POLL_MIN_MS } from "../../packages/ui/src/screens/session/session-activity.js";
import { SESSION_ACTIVITY_POLL_MIN_MS } from "@agentx/contracts/web";
import { useSessionIdentity } from "../../packages/ui/src/api/session-safety.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(() => { vi.restoreAllMocks(); });

it("waits at least 3 s between reads of the agent's activity while the live connection is up, 1 s otherwise", () => {
 expect(SESSION_ACTIVITY_LIVE_POLL_MIN_MS).toBe(3_000);
 expect(nextWait({ events: [{} as never], full: false }, 5_000)).toBe(SESSION_ACTIVITY_POLL_MIN_MS);
 expect(nextWait({ events: [{} as never], full: false }, 5_000, true)).toBe(3_000);
 expect(nextWait({ events: [], full: false }, 1_000, true)).toBe(3_000);
 expect(nextWait({ events: [], full: false }, 4_000, true)).toBe(5_000);
 expect(nextWait({ events: [], full: true }, 5_000, true)).toBe(0);
});

it("a watching page keeps who you are for 30 s; a page that opens a composer reads it fresh on every mount", async () => {
 const count = async (stale: number) => {
  const f = fakeHost(async () => ({ status: 200, body: meFixture() })), query = createQueryClient();
  const Probe = () => { const identity = useSessionIdentity(f.host, true, stale);return createElement("span", { "data-testid": "who" }, identity.data === undefined ? "unread" : "read"); };
  const tree = () => h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: createElement(Probe) }) });
  const first = renderUi(tree());await vi.waitFor(() => expect(screen.getByTestId("who").textContent).toBe("read"));first.unmount();
  const second = renderUi(tree());await vi.waitFor(() => expect(screen.getByTestId("who").textContent).toBe("read"));await new Promise(resolve => setTimeout(resolve, 50));second.unmount();query.clear();
  return f.request.mock.calls.filter(([r]) => r.path === "/v1/app/me").length;
 };
 expect(await count(30_000)).toBe(1);
 expect(await count(0)).toBe(2);
});
