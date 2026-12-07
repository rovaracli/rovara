// @vitest-environment jsdom
// The lessons learning model keeps its own default rules: an untouched Save writes nothing, an explicit pin can be cleared, and a draft is captured once even when the effective default
// changes on a refetch. (The company model and the per-step pickers that used to be tested here are gone: models are pinned on the company's one AI record, see ai-policy.test.ts.)
import { expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { LearningModelCard } from "../../packages/ui/src/screens/admin/ai-spending/LearningModelCard.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const A = "claude-sonnet-5-5", B = "claude-haiku-5-5";
const back = "Go back to Rovara's default";
const org = "org_aaaaaaaaaaaaaaaaaaaa", person = "a".repeat(64);
function mount(respond?: (r: ApiRequest) => ApiResponse | Promise<ApiResponse> | undefined) {
 const state = { learning: null as string | null, effective: A };
 const f = fakeHost(async r => {
  const custom = respond?.(r); if (custom !== undefined) return custom;
  if (r.path === "/v1/app/org/learning-model") {
   if (r.method === "PUT") state.learning = (r.body as { model: string | null }).model;
   return { status: 200, body: { model: state.learning ?? state.effective, source: state.learning === null ? "install" : "company", offered: [A, B], preselect: state.learning ?? A, canChange: true } };
  }
  return { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Not available yet." } } };
 });
 const query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(LearningModelCard, { orgId: org, developerId: person, role: "owner" }) }) }));
 return { ...f, state, query, close: () => { ui.unmount(); query.clear(); } };
}
async function ready() { await screen.findByTestId("learning-model-current"); }
function writes(f: ReturnType<typeof mount>) { return f.request.mock.calls.map(([r]) => r).filter(r => r.method !== "GET"); }

it("learning default: untouched Save learning model is disabled; an explicit pin can be cleared", async () => {
 const f = mount(); try {
  await ready(); const row = screen.getByTestId("learning-model-card");
  expect(row.textContent).toContain(`Rovara's default (currently Claude Sonnet 5.5)`);
  const save = within(row).getByRole("button", { name: "Save learning model" });
  expect(save).toHaveProperty("disabled", true); fireEvent.click(save); expect(writes(f)).toEqual([]);
  fireEvent.change(within(row).getByRole("combobox"), { target: { value: A } });
  fireEvent.click(save); await waitFor(() => expect(row.textContent).toContain("Your choice: Claude Sonnet 5.5"));
  fireEvent.click(within(row).getByRole("button", { name: back }));
  await waitFor(() => expect(row.textContent).toContain("Rovara's default (currently Claude Sonnet 5.5)"));
  expect(writes(f).map(r => [r.path, r.body])).toEqual([["/v1/app/org/learning-model", { model: A }], ["/v1/app/org/learning-model", { model: null }]]);
 } finally { f.close(); }
});

it("effective-default refetches cannot turn the preselect into a change", async () => {
 const f = mount(); try {
  await ready(); f.state.effective = B;
  await act(async () => { await f.query.invalidateQueries({ queryKey: ["ai-spend", org, person, "owner"] }); });
  expect(writes(f)).toEqual([]);
  expect(within(screen.getByTestId("learning-model-card")).getByRole("button", { name: "Save learning model" })).toHaveProperty("disabled", true);
 } finally { f.close(); }
});

it("captures an explicit learning draft once even if the effective default changes on refetch", async () => {
 const f = mount(); try {
  await ready(); fireEvent.change(screen.getByLabelText("Learning model"), { target: { value: B } });
  f.state.effective = B;
  await act(async () => { await f.query.invalidateQueries({ queryKey: ["ai-spend", org, person, "owner", "learning-model"] }); });
  expect(screen.getByLabelText("Learning model")).toHaveProperty("value", B);
  fireEvent.click(within(screen.getByTestId("learning-model-card")).getByRole("button", { name: "Save learning model" }));
  await screen.findByTestId("learning-model-saved");
  expect(writes(f).map(r => r.body)).toEqual([{ model: B }]);
 } finally { f.close(); }
});
