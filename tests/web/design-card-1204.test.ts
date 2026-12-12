// @vitest-environment jsdom
// Design card 1204 (web): the "Approve this design?" card says what the design is (G1204-94), "Open the details" opens the details beside the card instead of reloading it (G1204-91),
// and the Plan panel shows the design or the agent's draft as readable sections, with the data one press further (G1204-95).
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import type { SessionActivityItem } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { readDecisions } from "../../packages/ui/src/api/decisions.js";
import { readPlan } from "../../packages/ui/src/api/work.js";
import { DecisionCard, type DecisionCardActions } from "../../packages/ui/src/design/DecisionCard.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { TaskPageBoundary } from "../../packages/ui/src/screens/session/task-page-policy.js";
import { ApprovalContext } from "../../packages/ui/src/screens/session/stream/ApprovalContext.js";
import { RailPlan } from "../../packages/ui/src/screens/session/stream/RailPanels.js";
import { sectionsOfDraft } from "../../packages/ui/src/screens/session/stream/plan-sections.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const fixture = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
const designCard = () => readDecisions(DecisionCardsViewReaderSchema.parse(fixture.views["approve_design"]))[0]!;
const TASK = "11111111-1111-4111-8111-111111111111";
const DESIGN = {
 taskId: TASK, document: "design", version: 1, approved: false, current: true,
 summary: { headline: "Retry failed payments", checks: [] },
 requirements: [
  { id: "1", title: "Payments that time out are retried.", criteria: [{ id: "1.1", when: "", then: "The retry waits longer each time.", taskIds: [] }, { id: "1.2", when: "", then: "Three tries at most, then the failure is shown.", taskIds: [] }] },
  { id: "2", title: "A payment is never charged twice.", criteria: [{ id: "2", when: "", then: "A payment is never charged twice.", taskIds: [] }] },
 ],
 notChanging: ["The refund flow stays as it is."], files: ["src/retry.ts", "src/charge.ts"], risks: ["A slow gateway could hold a retry open."], cited: ["src/charge.ts:10-24"],
};
const served = (body: unknown = DESIGN) => fakeHost(async r => r.path.endsWith("/documents/design") ? { status: 200, body } : { status: 404, body: {} });
const noActions: DecisionCardActions = { onOpenEvidence: async () => undefined, onApprove: async () => ({ kind: "decided", outcome: "approved" }), onReject: async () => ({ kind: "decided", outcome: "rejected" }), onStale: () => undefined };

it("W1211-34 the design card shows the design record's approach, what changes and the risks, never the requirement lines again", async () => {
 const record = { approach: "Retry in the charge client with a backoff; the gateway is not touched.", changes: [{ area: "repo/shop/src/retry.ts", change: "add the backoff loop", why: "one place for retries" }], risks: [{ risk: "A slow gateway holds a retry open.", mitigation: "a 30 s cap" }], covers: [{ requirementId: "1" }] };
 const f = served({ ...DESIGN, design: record }), query = createQueryClient();
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineDesktopArea, { children: h(ApprovalContext, { session: { money: undefined } as never, task: { taskId: TASK, runEstimate: undefined } as never, decision: designCard() }) }) }) }));
 await waitFor(() => expect(screen.getByRole("list", { name: "Approach" })).toBeTruthy());
 expect(screen.getByRole("list", { name: "Approach" }).textContent).toBe("Retry in the charge client with a backoff; the gateway is not touched.");
 expect(screen.getByRole("list", { name: "What changes" }).textContent).toBe("src/retry.ts: add the backoff loop");
 expect(screen.getByRole("list", { name: "Risks" }).textContent).toBe("A slow gateway holds a retry open. (a 30 s cap)");
 expect(screen.queryByRole("list", { name: "What you are approving" })).toBeNull();
 expect(screen.queryByRole("list", { name: "How it will work" })).toBeNull();
 expect(document.body.textContent).not.toContain("The retry waits longer each time.");
 view.unmount();query.clear();
});

it("G1204-94 an older design (no design record) shows its files and what stays, not the requirement lines", async () => {
 const f = served(), query = createQueryClient();
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineDesktopArea, { children: h(ApprovalContext, { session: { money: undefined } as never, task: { taskId: TASK, runEstimate: undefined } as never, decision: designCard() }) }) }) }));
 await waitFor(() => expect(screen.getByRole("group", { name: "Files that change" })).toBeTruthy());
 expect(screen.getByRole("group", { name: "Files that change" }).textContent).toBe("src/retry.ts, src/charge.ts");
 expect(screen.getByRole("group", { name: "Not changing" }).textContent).toBe("The refund flow stays as it is.");
 expect(screen.queryByRole("list", { name: "What you are approving" })).toBeNull();
 expect(document.body.textContent).not.toContain("schemaVersion");
 view.unmount();query.clear();
});

it("G1204-94 a design that names no files uses the files Code's own card lists", async () => {
 const f = served({ ...DESIGN, files: undefined }), query = createQueryClient();
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineDesktopArea, { children: h(ApprovalContext, { session: { money: undefined } as never, task: { taskId: TASK, runEstimate: undefined } as never, decision: designCard() }) }) }) }));
 await waitFor(() => expect(screen.getByRole("group", { name: "Files that change" })).toBeTruthy());
 expect(screen.getByRole("group", { name: "Files that change" }).textContent).toBe("src/retry.ts");
 view.unmount();query.clear();
});

it("G1204-94 a design that is not saved yet adds nothing to the card (no empty headings)", async () => {
 const f = fakeHost(async () => ({ status: 404, body: {} })), query = createQueryClient();
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineDesktopArea, { children: h(ApprovalContext, { session: { money: undefined } as never, task: { taskId: TASK, runEstimate: undefined } as never, decision: designCard() }) }) }) }));
 await waitFor(() => expect(f.request).toHaveBeenCalled());
 expect(screen.queryByText("What you are approving")).toBeNull();
 view.unmount();query.clear();
});

it("G1204-91 on the task page Open the details opens the design and its checks beside the card, with no reload", async () => {
 const f = served(), query = createQueryClient();
 const router = createMemoryRouter([{ path: "*", element: h(TaskPageBoundary, { children: h(DecisionCard, { decision: designCard(), actions: noActions }) }) }], { initialEntries: ["/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa"] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineDesktopArea, { children: h(RouterProvider, { router }) }) }) }));
 expect(screen.queryByRole("link", { name: "Open the details" })).toBeNull();
 fireEvent.click(await screen.findByRole("button", { name: "Open the details" }));
 const details = await screen.findByTestId("decision-details");
 await waitFor(() => expect(within(details).getByText("Payments that time out are retried.")).toBeTruthy());
 for (const text of ["The design", "Payments that time out are retried.", "The retry waits longer each time.", "src/retry.ts", "The refund flow stays as it is.", "A slow gateway could hold a retry open.", "src/charge.ts:10-24"]) expect(details.textContent).toContain(text);
 // G1204-94 review: the task's name is said once (the drawer's header), not again as the document's headline.
 expect(within(screen.getByRole("dialog")).getAllByText("Retry failed payments")).toHaveLength(1);
 // Code's "Files named: 1 file" chip and its "always gets a look first" line say nothing the details do not already say better, so they are not repeated here.
 expect(details.textContent).not.toContain("Files named");
 expect(details.textContent).not.toContain("Checks and evidence");
 expect(details.textContent).not.toContain("always gets a look first");
 expect(details.textContent).not.toContain("Why this needs a look");
 // The document lists the files, so Code's card group of the same name is not drawn a second time.
 expect(within(details).getAllByText("Files that change")).toHaveLength(1);
 expect(details.textContent).not.toContain("schemaVersion");
 expect(router.state.location.pathname + router.state.location.search).toBe("/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa");
 view.unmount();query.clear();router.dispose();
});

it("G1204-94 when the document names no files Code's own chip stays, and a reason Code does give is shown", async () => {
 const base = designCard(), decision = { ...base, details: [...base.details, { title: "Why this needs a look", lines: ["The design touches the payments path."] }] };
 const f = served({ ...DESIGN, files: undefined, headline: undefined }), query = createQueryClient();
 const router = createMemoryRouter([{ path: "*", element: h(TaskPageBoundary, { children: h(DecisionCard, { decision, actions: noActions }) }) }], { initialEntries: ["/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa"] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineDesktopArea, { children: h(RouterProvider, { router }) }) }) }));
 fireEvent.click(await screen.findByRole("button", { name: "Open the details" }));
 const details = await screen.findByTestId("decision-details");
 await waitFor(() => expect(details.textContent).toContain("Files named: 1 file"));
 expect(details.textContent).toContain("The design touches the payments path.");
 view.unmount();query.clear();router.dispose();
});

it("G1204-94 the design sits INSIDE the card, under its question and above its buttons, with real headings, three lines a part and a link to the rest", async () => {
 const many = { ...DESIGN, files: ["a.ts", "b.ts", "c.ts", "d.ts", "e.ts"] };
 const f = served(many), query = createQueryClient(), decision = designCard();
 const router = createMemoryRouter([{ path: "*", element: h(TaskPageBoundary, { children: h(DecisionCard, { decision, actions: { ...noActions, onRequestChanges: async () => ({ kind: "decided" as const, outcome: "rejected" as const }) }, context: h(ApprovalContext, { session: { money: undefined } as never, task: { taskId: TASK, runEstimate: undefined } as never, decision }) }) }) }], { initialEntries: ["/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa"] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineDesktopArea, { children: h(RouterProvider, { router }) }) }) }));
 const context = await screen.findByTestId("approval-context");
 const frame = context.closest("[data-risk]")!;
 expect(frame).not.toBeNull();
 expect(frame.textContent).toContain("Approve this design?");
 // Order inside the card: the question, then the design, then the buttons.
 const approve = within(frame as HTMLElement).getByRole("button", { name: "Approve" });
 expect(frame.querySelector(".rv-decision-question")!.compareDocumentPosition(context) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect(context.compareDocumentPosition(approve) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect(within(frame as HTMLElement).getByRole("button", { name: /Ask for changes/ })).toBeTruthy();
 expect(within(context).getAllByRole("heading", { level: 4 }).map(heading => heading.textContent)).toEqual(["Files that change", "Not changing"]);
 expect(screen.getByRole("group", { name: "Files that change" }).textContent).toContain("a.ts, b.ts, c.ts");
 expect(screen.getByRole("group", { name: "Files that change" }).textContent).not.toContain("d.ts");
 // Code's own "Files named" chip is not drawn a second time under the files.
 expect(frame.textContent).not.toContain("Files named");
 fireEvent.click(within(context).getByRole("button", { name: "and 2 more" }));
 const details = await screen.findByTestId("decision-details");
 await waitFor(() => expect(within(details).getByText("e.ts")).toBeTruthy());
 view.unmount();query.clear();router.dispose();
});

it("G1204-91 outside the task page the link still goes to the task", () => {
 const query = createQueryClient();
 const router = createMemoryRouter([{ path: "*", element: h(DecisionCard, { decision: designCard(), actions: noActions }) }], { initialEntries: ["/app"] });
 const view = renderUi(h(AppHostProvider, { host: served().host, children: h(QueryClientProvider, { client: query, children: h(MantineDesktopArea, { children: h(RouterProvider, { router }) }) }) }));
 expect(screen.getByRole("link", { name: "Open the details" }).getAttribute("href")).toContain("decision=approve_design");
 view.unmount();query.clear();router.dispose();
});

it("G1204-94 the plan reader keeps the files, risks and cited code a document names", () => {
 const plan = readPlan({ version: 1, summary: { headline: "H", checks: [] }, requirements: [], files: ["a.ts", 3], risks: ["r"], cited: ["a.ts:1-2"] });
 expect(plan).toMatchObject({ files: ["a.ts"], risks: ["r"], cited: ["a.ts:1-2"] });
 expect(readPlan({ version: 1, summary: { headline: "H", checks: [] }, requirements: [] })).toMatchObject({ files: undefined, risks: undefined, cited: undefined });
});

const DRAFT = JSON.stringify({ schemaVersion: 1, title: "Add the retry", why: [{ text: "Timeouts are dropped.", author: "Priya" }], claims: [{ id: "1", text: "A timeout is retried.", evidence: [{ kind: "code", path: "src/charge.ts", startLine: 10, endLine: 24 }], children: [{ id: "1.1", text: "It waits longer each time." }] }], notChanging: ["Refunds"], risks: ["A slow gateway."], filesChanged: ["src/retry.ts"] }, null, 2);

it("G1204-95 an agent's draft reads as sections, and bad JSON is left to the data view", () => {
 expect(sectionsOfDraft(DRAFT)).toEqual({ title: "Add the retry", claims: [{ id: "1", text: "A timeout is retried.", how: ["It waits longer each time."] }], files: ["src/retry.ts"], notChanging: ["Refunds"], risks: ["A slow gateway."], cited: ["src/charge.ts:10-24"], checks: [] });
 expect(sectionsOfDraft("{\n  \"schemaVersion\": 1,")).toBeUndefined();
 expect(sectionsOfDraft("{\"a\":1}")).toBeUndefined();
});

const draftItems = (): SessionActivityItem[] => [{ kind: "message", role: "assistant", operationId: "op-1", sequence: 1, text: "Here is the plan.\n\n```agentx-plan\n" + DRAFT + "\n```", at: "2026-12-04T10:00:00.000Z" } as unknown as SessionActivityItem];
const drawPlan = (f: ReturnType<typeof fakeHost>, items: SessionActivityItem[]) => {
 const query = createQueryClient();
 return { query, view: renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineDesktopArea, { children: h(RailPlan, { taskId: TASK, stage: "design", items }) }) }) })) };
};

it("G1204-95 with no plan saved the Plan panel shows the design waiting for approval as sections", async () => {
 const { view, query } = drawPlan(served(), draftItems());
 await waitFor(() => expect(screen.getByText(/design waiting for your approval/u)).toBeTruthy());
 for (const text of ["Design v1", "Payments that time out are retried.", "The retry waits longer each time.", "src/retry.ts", "The refund flow stays as it is."]) expect(document.body.textContent).toContain(text);
 expect(screen.queryByText("Show the plan as data")).toBeNull();
 view.unmount();query.clear();
});

it("G1204-95 with neither a plan nor a design the draft is sections first and data second", async () => {
 const f = fakeHost(async () => ({ status: 404, body: {} })), { view, query } = drawPlan(f, draftItems());
 await waitFor(() => expect(screen.getByText(/latest draft/u)).toBeTruthy());
 for (const text of ["Add the retry", "A timeout is retried.", "It waits longer each time.", "src/retry.ts", "Refunds", "A slow gateway.", "src/charge.ts:10-24"]) expect(document.body.textContent).toContain(text);
 expect(screen.getByText("Show the plan as data")).toBeTruthy();
 expect(document.body.textContent).not.toContain("schemaVersion");
 view.unmount();query.clear();
});

// Review of #499: the Plan panel lists the parts in the card's and the details' order (files, then what stays), and two claims a model gave the same id are both drawn, with no duplicate-key warning.
it("the Plan panel lists the files before what stays, as the card and the details do", async () => {
 const { view, query } = drawPlan(served(), []);
 await waitFor(() => expect(screen.getByTestId("plan-files")).toBeTruthy());
 expect(screen.getByTestId("plan-files").compareDocumentPosition(screen.getByTestId("plan-not-changing")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 view.unmount();query.clear();
});

it("two claims with the same id are both shown, and React sees no duplicate key", async () => {
 const same = JSON.stringify({ schemaVersion: 1, title: "T", claims: [{ id: "1", text: "First claim." }, { id: "1", text: "Second claim." }] }, null, 2);
 const items = [{ kind: "message", role: "assistant", operationId: "op-1", sequence: 1, text: "Here is the plan.\n\n```agentx-plan\n" + same + "\n```", at: "2026-12-04T10:00:00.000Z" } as unknown as SessionActivityItem];
 const errors: string[] = [], original = console.error;
 console.error = (...args: unknown[]) => { errors.push(args.map(String).join(" ")); };
 try {
  const { view, query } = drawPlan(fakeHost(async () => ({ status: 404, body: {} })), items);
  await waitFor(() => expect(screen.getByText("Second claim.")).toBeTruthy());
  expect(screen.getByText("First claim.")).toBeTruthy();
  expect(errors.filter(line => /same key|unique "key"/u.test(line))).toEqual([]);
  view.unmount();query.clear();
 } finally { console.error = original; }
});
