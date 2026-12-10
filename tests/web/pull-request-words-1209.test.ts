// @vitest-environment jsdom
// Rovara opens a task's pull request as a draft and then marks it ready for review, so the sign-in page, which shows the end of a task, says "pull request", not "draft PR" (beta 2026-12-09:
// the pull request people found on GitHub was ready for review while every word said draft).
import { expect, it } from "vitest";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { AuthStage } from "../../packages/ui/src/screens/signed-out/AuthStage.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

it("the sign-in page's steps and preview call the end of a task a pull request, never a draft PR", () => {
 const f = fakeHost(), query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/sign-in"], children: h(AuthStage, { testId: "stage", children: h("p", {}, "Sign in") }) }) }) }), { theme: "light" });
 try {
  const text = document.body.textContent ?? "";
  expect(text).toContain("Review the pull request");
  expect(text).toContain("review the pull request from one connected workspace");
  expect(text).toContain("Pull request ready");
  expect(text).not.toMatch(/draft pr|draft pull request/iu);
 } finally { ui.unmount();query.clear(); }
});
