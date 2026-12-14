// @vitest-environment jsdom
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { AnswerView } from "../../packages/ui/src/screens/answers/AnswerView.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
const ok = (body: unknown): ApiResponse => ({ status: 200, body });

it("every citation marker reaches its own source when several past answers are mounted", async () => {
 const f = fakeHost(async () => ok(meFixture()));
 const query = createQueryClient();
 const sources = [1, 2, 3, 4, 5].map(n => ({ n, repo: "web", path: `src/file${n}.ts`, commit: "a".repeat(40), line: n }));
 const answer = { threadId: "thread-1", outcome: "answered" as const, text: "First [1] and fifth [5].", sources, unconfirmed: [], wikiPages: [] };
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { children: h("div", {}, h(AnswerView, { project: "payments", answer, repositories: [] }), h(AnswerView, { project: "payments", answer, repositories: [] }), h(AnswerView, { project: "payments", answer: { ...answer, text: "Only [1].", sources: sources.slice(0, 1) }, repositories: [] })) }) }) }));
 try {
  for (const marker of screen.getAllByRole<HTMLAnchorElement>("link", { name: /^Source /u })) {
   const target = document.getElementById(marker.hash.slice(1));
   expect(target).not.toBeNull();expect(target!.closest('[data-testid="answer"]')).toBe(marker.closest('[data-testid="answer"]'));
  }
  const ids = [...document.querySelectorAll('[id*="answer-source-"]')].map(el => el.id);expect(new Set(ids).size).toBe(ids.length);
 } finally { ui.unmount();query.clear(); }
});
