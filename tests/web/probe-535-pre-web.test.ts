// @vitest-environment jsdom
// PRE-REVIEW PROBES for Cloud PR 535 (review-535-pre, never pushed). A failing probe is a finding against Code f88516d65 (PR 1935).
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { DecisionCard } from "../../packages/ui/src/design/DecisionCard.js";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { readDecisions } from "../../packages/ui/src/api/decisions.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

// ---- decision card as Code f88516d65 serves it (project.ts keepGoingWords / spendActions / keepGoingCardMember) ----
const views = (JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> }).views;
const REJECT_REASONS = ["wrong_problem", "wrong_approach", "too_big", "missing_test", "not_now", "other"];
const NO_ROOM = "This task is at the company's limit for one task.", UNREADABLE = "Rovara couldn't read this task's limit just now. Try again.";
function codeCard(state: "room" | "no_room" | "unreadable", member = false): unknown {
  const view = JSON.parse(JSON.stringify(views["approve_spend"])) as { cards: Array<Record<string, unknown>> };
  const card = view.cards[0]!, base = "/v1/app/decisions/approve_spend/spr1";
  const open = { kind: "open", label: "Open", href: "/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa?decision=approve_spend%3Aspr1", method: "GET" };
  const close = { kind: "reject", label: "Close task", href: base + "/reject", method: "POST" };
  Object.assign(card, {
    question: state === "unreadable" ? UNREADABLE : state === "no_room" ? NO_ROOM : member ? "Keep going? This task reached its limit." : "Keep going? This task reached its limit. Add $5.00 more?",
    next: { text: state === "unreadable" ? "Open the task to check again, or close it to end it." : state === "no_room" ? "Nothing more can be added to this task. Close the task to end it, or start a new task." : "The task goes on from where it stopped. Close the task instead to end it." },
    evidence: [{ kind: "cost", label: "Task limit", value: state === "unreadable" ? "Not readable just now" : state === "no_room" || member ? "Reached" : "Reached; $5.00 more asked", state: "unknown" }],
    risk: "low", riskReasons: [], friction: { expandEvidenceFirst: false, secondPerson: false },
    actions: state === "room" ? [{ kind: "approve", label: "Keep going", href: base + "/approve", method: "POST" }, close, open] : [close, open],
    rejectReasons: REJECT_REASONS,
    ...(member ? {} : { keepGoing: { moreUsd: state === "room" ? 5 : 0, answerer: "task_owner", limitUsd: 10, companyMaxUsd: 10, ...(state === "no_room" ? { noRoom: true } : {}), ...(state === "unreadable" ? { unreadable: true } : {}) } }),
  });
  return view;
}
function mountCard(view: unknown) {
  const decision = readDecisions(DecisionCardsViewReaderSchema.parse(view))[0]!;
  const onApprove = vi.fn(async () => ({ kind: "decided" as const, outcome: "approved" as const })), onReject = vi.fn(async () => ({ kind: "decided" as const, outcome: "rejected" as const }));
  const router = createMemoryRouter([{ path: "/", element: h(DecisionCard, { decision, actions: { onOpenEvidence: vi.fn(async () => undefined), onApprove, onReject, onAuthorityRefused: () => false, onHasUnknownApproval: async () => false, onStale: () => undefined } as never }) }]);
  const ui = renderUi(h(AppHostProvider, { host: fakeHost().host, children: h(MantineAppearance, { children: h(RouterProvider, { router }) }) }));
  return { onApprove, onReject, close() { ui.unmount(); router.dispose(); } };
}
for (const [state, member] of [["no_room", false], ["unreadable", false], ["no_room", true], ["unreadable", true], ["room", false]] as const) it(`CARD: ${state}${member ? " (member copy, no keepGoing member)" : ""} draws ${state === "room" ? "Keep going and Close" : "only Close; no Keep going button"}`, async () => {
  const s = mountCard(codeCard(state, member));
  try {
    expect(screen.queryByRole("button", { name: "Keep going" }) !== null).toBe(state === "room");
    expect(screen.queryByRole("button", { name: "Close task" })).not.toBeNull();
    expect(screen.queryByTestId("keep-going-needs-admin")).toBeNull();
    expect(screen.queryByTestId("keep-going-admin-may")).toBeNull();
    if (state !== "room") expect(document.body.textContent).toContain(state === "no_room" ? NO_ROOM : UNREADABLE);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Close task" })); });
    expect(screen.getByRole("group", { name: "Close this task" })).not.toBeNull();
  } finally { s.close(); }
});
it("CARD: the unreadable card says 'Open the task to check again' while the person IS on the task page: there is no Check again on the card", () => {
  const s = mountCard(codeCard("unreadable"));
  try { expect(screen.queryByRole("button", { name: /check again/i })).not.toBeNull(); } finally { s.close(); }
});

// ---- the task page with Code's blocked record for each paused state ----
type Session = ReturnType<typeof workspaceFixture>;
function mount(first: Session) {
  const f = fakeHost(async r => {
    if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
    if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
    if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
    if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events: [] } };
    if (r.path.split("?", 1)[0]!.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
    if (r.path === "/v1/app/decisions") return { status: 404, body: {} };
    return { status: 200, body: { session: first } };
  });
  const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
  const sessionReads = () => f.request.mock.calls.filter(([r]) => r.method === "GET" && /\/v1\/app\/sessions\/[^/]+$/u.test(r.path.split("?", 1)[0]!)).length;
  return { ...f, sessionReads, close() { ui.unmount(); router.dispose(); query.clear(); } };
}
const paused = (blocked: Record<string, unknown>, o: { stopLimit: string; actions: string[]; status?: string }) =>
  workspaceFixture({ status: (o.status ?? "needs_person") as never, you: { ...workspaceFixture().you, actions: o.actions as never } }, { status: "FAILED", blocked, workflow: { ...workspaceWorkflow(), state: "BLOCKED", stage: "PLAN", revision: 16, blockReason: "x", stop: { limit: o.stopLimit } } });
const REASON = "Paused at its limit. The task has not failed: nothing was lost.";
const UNREAD = { kind: "paused_at_limit", reason: REASON, next: UNREADABLE, actions: ["check_again", "task.close"], primary: "check_again" };
const NOROOM = { kind: "paused_at_limit", reason: REASON, next: "This task is at the company's limit for one task. Close it, or start a new task.", actions: ["task.close"], primary: "task.close" };

for (const [name, record] of [["unreadable", UNREAD], ["no_room", NOROOM]] as const) {
  // What Cloud's server sends for such a task today: Code holds stop.limit "task"/"project_task" (keepGoingStopOf), Cloud's pausedAtLimit() only knows keep_going -> status needs_person, Retry offered.
  it(`PAGE ${name} (a): the top notice calls it paused, like the bar does`, async () => {
    const f = mount(paused(record, { stopLimit: "task", actions: ["retry", "close"] }));
    try {
      expect((await screen.findByTestId("now-blocked")).textContent).toContain("Paused at its limit");
      expect((await screen.findByTestId("task-ended-notice")).textContent).toContain("This task is paused");
    } finally { f.close(); }
  });
  it(`PAGE ${name} (b): no Retry button anywhere though Cloud's server still lists retry for stop.limit task/project_task`, async () => {
    const f = mount(paused(record, { stopLimit: "task", actions: ["retry", "close"] }));
    try {
      await screen.findByTestId("now-blocked");
      expect(screen.queryByRole("button", { name: /retry/i })).toBeNull();
    } finally { f.close(); }
  });
}
it("PAGE unreadable: 'Check again' in the bar re-reads the task (Code's check_again is a pure re-read) and offers Close", async () => {
  const f = mount(paused(UNREAD, { stopLimit: "keep_going", actions: ["close"], status: "paused" }));
  try {
    const bar = await screen.findByTestId("now-blocked");
    const before = f.sessionReads();
    await act(async () => { fireEvent.click(within(bar).getByRole("button", { name: "Check again" })); });
    await vi.waitFor(() => expect(f.sessionReads()).toBeGreaterThan(before));
  } finally { f.close(); }
});
it("PAGE paused, someone with no Keep going path (an admin not on the task: you.actions only watch/comment): no sentence tells them to 'Choose Keep going'", async () => {
  const f = mount(paused({ ...JSON.parse(readFileSync("tests/fixtures/code-goldens/blocked-record/paused_at_limit.json", "utf8")) }, { stopLimit: "keep_going", actions: ["watch", "comment"], status: "paused" }));
  try {
    const bar = await screen.findByTestId("now-blocked");
    expect(bar.textContent).not.toMatch(/choose keep going/iu);
  } finally { f.close(); }
});
it("PAGE paused (room): the top notice and the bar do not both carry the whole stop (the sentence appears once)", async () => {
  const f = mount(paused({ ...JSON.parse(readFileSync("tests/fixtures/code-goldens/blocked-record/paused_at_limit.json", "utf8")) }, { stopLimit: "keep_going", actions: ["close"], status: "paused" }));
  try {
    await screen.findByTestId("now-blocked");
    expect(screen.getAllByText(/nothing was lost/u)).toHaveLength(1);
  } finally { f.close(); }
});
it("PAGE paused: the header says the task is paused (a status chip, not blank / not 'Needs you')", async () => {
  const f = mount(paused({ ...JSON.parse(readFileSync("tests/fixtures/code-goldens/blocked-record/paused_at_limit.json", "utf8")) }, { stopLimit: "keep_going", actions: ["close"], status: "paused" }));
  try {
    await screen.findByTestId("now-blocked");
    const header = screen.getByTestId("session-header").textContent ?? "";
    console.log("HEADER TEXT:", header);
    expect(header).toMatch(/paused/iu);
  } finally { f.close(); }
});
