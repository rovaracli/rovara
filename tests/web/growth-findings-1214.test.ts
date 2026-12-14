// @vitest-environment jsdom
// BETA 12-14 (C-3): the stop where a grown change's reviews found problems lists what they found, read-only, in the card's left column. Code sends `growthFindings`; the page draws it and words nothing of its own. There is no Fix or
// Accept choice (the reviews of a grown change have no accept move): the card keeps Code's own buttons (Close) and the message box for asking for changes. A version reviewed before the words were kept shows the count and one sentence.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { growthFindingsOf } from "../../packages/ui/src/screens/task-view/GrowthFindings.js";
import { baseView } from "./support/task-view-fixtures.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(() => { cleanup();vi.unstubAllGlobals(); });
const SESSION = "ses_" + "a".repeat(20);
const HEADLINE = "The standard reviews found problems to fix. Ask for changes to get a new version reviewed, or close the task. No CI in this repo.";
const CLOSE = { id: "task.close", label: "Close task", allowed: true, confirm: "Close this task? Nothing more runs on it." };
const GROWTH = { level: "standard", mustFix: 2, items: [{ review: "security", text: "The key is written to the log. (src/log.ts:3)" }, { review: "code", text: "The retry loop never stops. (src/retry.ts:9)" }] };
const stop = (over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({
 ...baseView, stage: "pull_request", status: "needs_you", move: { who: "you" }, wait: { code: "REVIEW_FINDINGS" }, headline: HEADLINE, action: CLOSE, secondary: [], prs: [{ repo: "orders-web", url: "https://github.com/acme/orders-web/pull/7", number: 7, state: "open", checks: "pass" }], growthFindings: GROWTH, ...over });
 if (read === undefined) throw new Error("does not read");return read; };
function draw(shown: OneTaskView) {
 const fake = fakeHost(async request => ({ status: 200, body: request.method === "POST" ? { done: true } : {} })), client = createQueryClient();
 return renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-14T09:00:00Z") })))));
}
const phone = () => vi.stubGlobal("matchMedia", (query: string) => ({ matches: /max-width:\s*(\d+)px/u.test(query) && Number(/max-width:\s*(\d+)px/u.exec(query)![1]) >= 640, media: query, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined, onchange: null, dispatchEvent: () => false }));

describe("the grown change's findings stop", () => {
 it("lists each finding in the left column, security first, numbered, with where it is, and the whole headline", () => {
  draw(stop());
  const box = screen.getByTestId("task-view-box");
  expect(box.querySelector("#task-view-headline")!.textContent).toBe(HEADLINE);
  const list = within(box).getByTestId("findings-list");
  const rows = within(list).getAllByTestId("finding");
  expect(rows.map(row => row.textContent)).toEqual(["1. The key is written to the log.src/log.ts:3", "2. The retry loop never stops.src/retry.ts:9"]);
  expect(within(list).getByText("Security review")).toBeTruthy();
  expect(within(list).getByText("Code review")).toBeTruthy();
  expect(screen.getByTestId("growth-findings-title").textContent).toBe("What the standard reviews found: 2 things to fix");
  expect(screen.getByTestId("growth-findings-way-on").textContent).toMatch(/cannot be accepted/u);
  expect(document.querySelector("[data-testid=growth-findings]")!.closest("[data-two-column]"), "in the card's body, not its decision column").not.toBeNull();
 });
 it("offers no Fix or Accept choice and no resolve button: Code's Close stays, and asking for changes is the message box", () => {
  draw(stop());
  expect(screen.queryByTestId("finding-choice")).toBeNull();
  expect(screen.queryByRole("radio")).toBeNull();
  expect(screen.queryByRole("button", { name: /accept|send back to fix|resolve/iu })).toBeNull();
  expect(screen.getByRole("button", { name: "Close task" })).toBeTruthy();
  expect(within(screen.getByTestId("task-view-message")).getByRole("textbox", { name: /Ask for changes/u })).toBeTruthy();
 });
 it("a version reviewed before the words were kept shows the count and one honest sentence, no empty column", () => {
  draw(stop({ growthFindings: { level: "standard", mustFix: 1, items: [] } }));
  expect(screen.getByTestId("growth-findings-title").textContent).toBe("What the standard reviews found: 1 thing to fix");
  expect(screen.getByTestId("growth-findings-unkept").textContent).toMatch(/only the count is known/u);
  expect(screen.queryByTestId("findings-list")).toBeNull();
 });
 it("says how many more there are when Code kept fewer than the reviews counted", () => {
  draw(stop({ growthFindings: { ...GROWTH, mustFix: 14 } }));
  expect(screen.getByTestId("growth-findings-more").textContent).toBe("12 more not shown here.");
 });
 it("draws on a phone in the same order, headline then the findings, then the buttons", () => {
  phone();
  draw(stop());
  const box = screen.getByTestId("task-view-box");
  const order = [box.querySelector("#task-view-headline"), within(box).getByTestId("growth-findings"), within(box).getByRole("button", { name: "Close task" })] as Element[];
  expect(order[0]!.compareDocumentPosition(order[1]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(order[1]!.compareDocumentPosition(order[2]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 });
 it("is drawn only at that stop: not for another wait, not for a view that carries none, not for an empty one", () => {
  expect(growthFindingsOf(stop())).toMatchObject({ level: "standard" });
  expect(growthFindingsOf(stop({ wait: { code: "QUESTION" } }))).toBeUndefined();
  expect(growthFindingsOf(stop({ growthFindings: undefined }))).toBeUndefined();
  expect(growthFindingsOf(stop({ growthFindings: { level: "standard", mustFix: 0, items: [] } }))).toBeUndefined();
  draw(stop({ growthFindings: undefined }));
  expect(screen.queryByTestId("growth-findings")).toBeNull();
 });
 it("has no accessibility violations", async () => {
  const { container } = draw(stop());
  await expectNoAxeViolations(container);
 });
});
