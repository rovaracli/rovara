// @vitest-environment jsdom
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { ProjectHowWeWorkRoute } from "../../packages/ui/src/screens/rules-lessons-read/LazyPages.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { renderUi } from "./support/render.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { h } from "./support/h.js";
import { howWeWorkHost } from "./support/how-we-work-fixture.js";

it("keeps hosted How we work read-only and never sends the person to a file in their repo", async () => {
 const cell = howWeWorkHost(), query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: cell.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/projects/payments/how-we-work"], children: h(Announcer, { children: h(Routes, { children: h(Route, { path: "/app/projects/:name/how-we-work", element: h(ProjectHowWeWorkRoute, {}) }) }) }) }) }) }), { theme: "light" });
 await screen.findByRole("heading", { name: /^1\. Rules/u });
 expect(ui.container.textContent).not.toMatch(/playbook\.yaml|\.rovara/);
 expect(ui.container.querySelector('a[href*="github.com"]')).toBeNull();
 expect(screen.queryByRole("button", { name: /save|publish|review changes|remove/i })).toBeNull();
 expect(screen.queryByRole("textbox", { name: /project rules|instructions/i })).toBeNull();
 expect(cell.calls()).toContain("GET /v1/app/projects/payments/how-we-work");
 await expectNoAxeViolations(ui.container);
 ui.unmount();query.clear();
});
