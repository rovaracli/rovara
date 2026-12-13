import { h } from "../../support/h.js";
import { renderUi } from "../../support/render.js";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider, useSearchParams } from "react-router";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../../../packages/ui/src/host.js";
import { WikiSkillsReadEntry } from "../../../../packages/ui/src/screens/wiki-skills-read/ReadEntry.js";
import { createQueryClient } from "../../../../packages/ui/src/api/query.js";
import { fixtureHost, reply } from "./fixtures.js";
/** The test's own address picks the area (`?tab=wiki` or `?tab=skills`); the real mounts are the wiki reader's page (`/app/projects/<p>/wiki`) and How we work, covered by tests/web/g3-wiki-skills-mount.test.ts. */
function Area() { const [query] = useSearchParams(), tab = query.get("tab"); return h(WikiSkillsReadEntry, tab === "wiki" || tab === "skills" ? { area: tab } : {}); }
const wikiSkillsReadRoutes = () => [{ path: "/app/projects/:name", element: h(Area) }];
export function mount(path = "/app/projects/web?tab=wiki", respond: (r: ApiRequest) => ApiResponse | Promise<ApiResponse> = reply, client = createQueryClient()) {
 client.setDefaultOptions({ queries: { retry: false, gcTime: Infinity, staleTime: 0 } });
 const fixture = fixtureHost(respond), router = createMemoryRouter(wikiSkillsReadRoutes(), { initialEntries: [path] });
 const render = () => renderUi(h(AppHostProvider, { host: fixture.host, children: h(QueryClientProvider, { client, children: h(RouterProvider, { router }) }) }));
 const ui = render();
 return { ...fixture, ...ui, client, router, reopen: render, close() { ui.unmount(); client.clear(); } };
}
