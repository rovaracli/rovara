// The task page's Activity tab, rendered alone for tests: Live on (or off), the page's own visibility, and a host whose other reads (the timeline, the identity) answer "route not found"
// unless the test serves them.
import { createElement } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ApiRequest, ApiResponse, AppHost } from "../../../packages/ui/src/host.js";
import { AppHostProvider } from "../../../packages/ui/src/host.js";
import { createQueryClient } from "../../../packages/ui/src/api/query.js";
import { MantineAppearance } from "../../../packages/ui/src/design/MantineAppearance.js";
import { usePageVisible } from "../../../packages/ui/src/screens/session/presence.js";
import { ActivityPanel, LIVE_CHOICE_KEY } from "../../../packages/ui/src/screens/task-view/activity.js";
import { SESSION_FIXTURE_ID } from "./session-fixture.js";
import { renderUi } from "./render.js";

export const NOT_FOUND: ApiResponse = { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
/** Answers the activity route with `handler` and every other read with "route not found". */
export const onlyActivity = (handler: (request: ApiRequest) => Promise<ApiResponse>) => async (request: ApiRequest): Promise<ApiResponse> => (new URL(request.path, "https://cell.example").pathname.endsWith("/activity") ? handler(request) : NOT_FOUND);

function Panel({ repositories }: { repositories?: readonly string[] }) {
 return createElement(ActivityPanel, { sessionId: SESSION_FIXTURE_ID, visible: usePageVisible(), ...(repositories === undefined ? {} : { repositories }) });
}
/** Renders the Activity tab with Live on unless `live: false`. */
export function renderActivity(host: AppHost, options: { live?: boolean; repositories?: readonly string[] } = {}) {
 if (options.live !== false) host.storage.set(LIVE_CHOICE_KEY, "1");
 const client = createQueryClient();
 return renderUi(createElement(QueryClientProvider, { client }, createElement(AppHostProvider, { host, children: createElement(MantineAppearance, null, createElement(Panel, options.repositories === undefined ? {} : { repositories: options.repositories })) })));
}
