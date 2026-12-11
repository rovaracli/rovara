import { createQueryClient } from "../../../../packages/ui/src/api/query.js";
import { h } from "../../support/h.js";
import { renderUi } from "../../support/render.js";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router";
import { MantineAppearance } from "../../../../packages/ui/src/design/MantineAppearance.js";
import { AppHostProvider } from "../../../../packages/ui/src/host.js";
import { useParams } from "react-router";
import type { ReactNode } from "react";
import { CompanyRulesPage, SetupRecipesPage } from "../../../../packages/ui/src/screens/rules-lessons-read/LazyPages.js";
import { HowWeWorkPage } from "../../../../packages/ui/src/screens/rules-lessons-read/HowWeWorkPage.js";
import { ReadEntry } from "../../../../packages/ui/src/screens/rules-lessons-read/ReadEntry.js";
import { fakeHost } from "../../support/fake-host.js";
import { responder } from "./fixtures.js";
// The live tools inside the views (checkboxes, tabs) measure with ResizeObserver, which jsdom lacks.
globalThis.ResizeObserver ??= class { observe(): void { /* none */ } unobserve(): void { /* none */ } disconnect(): void { /* none */ } };
/** The project's How we work page as its route mounts it (the name is the route param). */
function ProjectTab({ skills, canEdit, repoCount }: { skills?: ReactNode; canEdit?: boolean; repoCount?: number }) { const { name } = useParams();return h(ReadEntry, { refName: "PROJECT", children: h(HowWeWorkPage, { project: name ?? "", ...(skills === undefined ? {} : { skills }), ...(canEdit === undefined ? {} : { canEdit }), ...(repoCount === undefined ? {} : { repoCount }) }) }); }
/** `project`: what the project page tells the tab about this person and project (`canEdit`: may change the rules kept in Rovara; `repoCount`: the project's repositories). */
export function mount(path = "/app/projects/payments/how-we-work", answer = responder(), skills?: ReactNode, project: { canEdit?: boolean; repoCount?: number } = {}) {
 const cell = fakeHost(answer), query = createQueryClient();
 query.setDefaultOptions({ queries: { retry: false, gcTime: 0, staleTime: 0 } });
 const router = createMemoryRouter([{ path: "/app/admin/how-we-work", element: h(CompanyRulesPage) }, { path: "/app/admin/how-we-work/recipes", element: h(SetupRecipesPage) }, { path: "/app/projects/:name/how-we-work", element: h(ProjectTab, { skills, ...project }) }, { path: "/app/projects/:name", element: h(ProjectTab, { skills, ...project }) }], { initialEntries: [path] });
 const view = renderUi(h(AppHostProvider, { host: cell.host, children: h(QueryClientProvider, { client: query }, h(MantineAppearance, null, h(RouterProvider, { router }))) }));
 return { ...cell, ...view, query, router };
}
