// @vitest-environment jsdom
// Batch 1215c: a spending-limit stop on the task page. (1) "Who can fix it" never says "(it retries first)" or "send us the reference" where nothing retries and there is no reference (a limit stop, or any stop with no incidentRef).
// (2) The page draws the stop exactly as Code's view sends it for each COMPANY_LIMIT_REACHED state (org, project, member, company_day, upkeep): the kicker and pill carry the short, the box carries the cause, the link to
// /app/admin/ai-spending and Continue. The fixtures are the views Code's task view builds for each state (Code PR 2217, typed-stop-words.ts: SPEND_LIMIT_CAUSE, SPEND_LIMIT_SHORT, stopFixLinkOf, `retryBeside`); the page reads the view alone, so
// nothing from the vendored contracts is needed here. Code PR 2219 adds two more states of the same stop, `customer_source` and `customer_source_held` (the gateway paused the project's use of the company's OWN AI account): no spending limit, so no
// link to Spending limits; the fixer is the requester, the action is Continue, and nothing retries or carries a reference.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { fixerWords } from "../../packages/ui/src/screens/task-view/words.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const NOW = new Date("2026-12-15T20:00:00.000Z");

type State = "org" | "project" | "member" | "company_day" | "upkeep";
/** Code's words for each limit (typed-stop-words.ts at Code PR 2217: SPEND_LIMIT_CAUSE and SPEND_LIMIT_SHORT). */
const LIMITS: Record<State, { cause: string; short: string }> = {
 org: { cause: "Your company reached its monthly AI spending limit. A company owner or admin can raise it on Spending limits; then choose Continue to resume.", short: "the company's monthly limit is reached" },
 project: { cause: "This project reached its monthly AI spending limit. A company owner or admin can raise it on Spending limits; then choose Continue to resume.", short: "the project's monthly limit is reached" },
 member: { cause: "Your monthly AI spending limit was reached. A company owner or admin can raise it on Spending limits; then choose Continue to resume.", short: "your monthly limit is reached" },
 company_day: { cause: "Your company reached today's AI spending limit. It starts again tomorrow (UTC); until then, ask whoever runs the install to raise it. Then choose Continue to resume.", short: "today's spending limit is reached" },
 upkeep: { cause: "This project's nightly upkeep reached its monthly spending limit. It starts again next month, or a company owner or admin can raise it on Spending limits.", short: "upkeep's monthly limit is reached" },
};
const CONTINUE = { id: "step.retry", label: "Continue", allowed: true };
const CLOSE = { id: "task.close", label: "Close the task", allowed: true, confirm: "Close this task? Nothing more runs on it." };

/** The view Code sends for a limit stop: an admin reader gets the link to Spending limits as the action (not the day's: no page of the company's raises it); anyone else gets the waiting line. Continue sits beside either. No incidentRef: it is no Rovara fault. */
function limitView(state: State, reader: "admin" | "other"): OneTaskView {
 const { cause, short } = LIMITS[state], day = state === "company_day";
 const stop = {
  code: "COMPANY_LIMIT_REACHED", params: { state }, cause, short, fixer: day ? "rovara" : "admin",
  action: day ? { id: "waiting.rovara", label: "Waiting on Rovara", allowed: false, whyNot: "This is Rovara's move. Ask Rovara." }
   : reader === "admin" ? { id: "link.fix", label: "Open spending limits", allowed: true, href: "/app/admin/ai-spending" }
   : { id: "waiting.admin", label: "Waiting on an admin", allowed: false, whyNot: "This is an admin's move. Ask a company admin." },
 };
 const read = parseTaskView({ ...VIEWS["stopped-admin"], stage: "build", status: "stopped", move: { who: day ? "rovara" : reader === "admin" ? "you" : "role", ...(day || reader === "admin" ? {} : { role: "an admin" }) }, headline: `Stopped: ${short}.`, stop, secondary: [CONTINUE, CLOSE] });
 if (read === undefined) throw new Error(`${state} does not read`);
 return read;
}

function draw(shown: OneTaskView) {
 const fake = fakeHost(async () => ({ status: 200, body: {} })), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: NOW })))));
 return fake;
}
const text = (element: Element | null | undefined): string => element?.textContent ?? "";
const box = () => screen.getByTestId("task-view-box");
const pressed = (fake: ReturnType<typeof fakeHost>) => fake.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST");

describe("fixerWords: a limit stop and a stop with no reference never promise a retry or a reference", () => {
 it("a Rovara stop with no incidentRef says just Rovara, whoever holds the button", () => {
  expect(fixerWords("rovara", { who: "you" }, { code: "PROVIDER_ERROR" })).toBe("Rovara");
  expect(fixerWords("rovara", { who: "rovara" }, { code: "PROVIDER_ERROR" })).toBe("Rovara");
 });
 it("a spending-limit stop says just Rovara even when a reference is somehow present", () => {
  expect(fixerWords("rovara", { who: "you" }, { code: "COMPANY_LIMIT_REACHED", incidentRef: "7F3K" })).toBe("Rovara");
  expect(fixerWords("rovara", { who: "rovara" }, { code: "COMPANY_LIMIT_REACHED", incidentRef: "7F3K" })).toBe("Rovara");
 });
 it("a Rovara fault that carries a reference keeps the retry and reference words", () => {
  expect(fixerWords("rovara", { who: "you" }, { code: "PLATFORM_ERROR", incidentRef: "7F3K" })).toBe("Rovara. You can retry; if it stops again, send us the reference");
  expect(fixerWords("rovara", { who: "rovara" }, { code: "PLATFORM_ERROR", incidentRef: "7F3K" })).toBe("Rovara (it retries first)");
 });
 it("the other fixers are unchanged", () => {
  expect(fixerWords("admin", { who: "you" }, { code: "COMPANY_LIMIT_REACHED" })).toBe("you");
  expect(fixerWords("admin", { who: "role", role: "an admin" }, { code: "COMPANY_LIMIT_REACHED" })).toBe("an admin");
  expect(fixerWords("owner", { who: "nobody" }, { code: "AI_NOT_SET_UP" })).toBe("the company owner");
 });
});

describe.each(Object.keys(LIMITS) as State[])("a spending-limit stop: %s", state => {
 const { cause, short } = LIMITS[state];
 it("says its short in the pill and the kicker, and its cause and who can fix it in the box", () => {
  draw(limitView(state, "admin"));
  expect(text(screen.getByTestId("task-view-status"))).toMatch(`Stopped · ${short}`);
  expect(text(box())).toMatch(`Stopped: ${short}`);
  const stop = screen.getByTestId("task-view-stop");
  expect(stop.dataset["code"]).toBe("COMPANY_LIMIT_REACHED");
  expect(text(stop)).toMatch(cause);
  // The day's limit is the install's (Rovara's to raise); the others are an admin's, said "you" to the admin who reads it. Neither promises a retry or a reference.
  expect(text(stop)).toMatch(state === "company_day" ? "Who can fix it: Rovara." : "Who can fix it: you.");
  expect(text(stop)).not.toMatch(/retries first|send us the reference|Reference/u);
 });
 it("offers Continue, and pressing it posts the step's retry", async () => {
  const fake = draw(limitView(state, "admin"));
  fireEvent.click(within(box()).getByRole("button", { name: "Continue" }));
  await waitFor(() => { expect(pressed(fake).map(request => request.path)).toEqual([`/v1/app/sessions/${SESSION}/actions/step.retry`]); });
 });
});

describe.each(["org", "project", "member", "upkeep"] as State[])("a spending-limit stop an admin can raise: %s", state => {
 it("names an admin as the fixer and offers a link to Spending limits that opens the page and posts nothing", async () => {
  const fake = draw(limitView(state, "admin"));
  expect(text(screen.getByTestId("task-view-stop"))).toMatch("Who can fix it: you.");
  const link = within(box()).getByRole("button", { name: "Open spending limits" });
  expect((link as HTMLButtonElement).disabled).toBe(false);
  fireEvent.click(link);
  await waitFor(() => { expect(fake.host.openExternal).toHaveBeenCalledWith("https://cell.example/app/admin/ai-spending"); });
  expect(pressed(fake)).toEqual([]);
 });
 it("a reader who is no admin sees the waiting line and whom to ask, no link, and still Continue", () => {
  draw(limitView(state, "other"));
  expect(text(screen.getByTestId("task-view-stop"))).toMatch("Who can fix it: an admin.");
  expect(within(box()).queryByRole("button", { name: "Open spending limits" })).toBeNull();
  expect(text(box())).toMatch("This is an admin's move. Ask a company admin.");
  expect(within(box()).getByRole("button", { name: "Continue" })).toBeTruthy();
 });
});

describe("the install's day limit: nobody here can raise it", () => {
 it("has no link, says it is Rovara's move and starts again tomorrow, and keeps Continue", () => {
  draw(limitView("company_day", "admin"));
  expect(within(box()).queryByRole("button", { name: "Open spending limits" })).toBeNull();
  expect(text(box())).toMatch("This is Rovara's move. Ask Rovara.");
  expect(text(screen.getByTestId("task-view-stop"))).toMatch("It starts again tomorrow (UTC)");
  expect(within(box()).getByRole("button", { name: "Continue" })).toBeTruthy();
 });
 it("says just Rovara when the reader holds the button too", () => {
  draw(parseTaskView({ ...limitView("company_day", "admin"), move: { who: "you" } })!);
  expect(text(screen.getByTestId("task-view-stop"))).toMatch("Who can fix it: Rovara.");
  expect(text(screen.getByTestId("task-view-stop"))).not.toMatch(/You can retry|reference/u);
 });
});

type SourceState = "customer_source" | "customer_source_held";
/** Code's words for the two stops of the company's own AI account (customer-source-stop.ts at Code PR 2219: CUSTOMER_SOURCE_STOP_CAUSE, CUSTOMER_SOURCE_HELD_CAUSE; typed-stop-words.ts: CUSTOMER_SOURCE_SHORT). */
const SOURCE: Record<SourceState, { cause: string; short: string }> = {
 customer_source: { cause: "Your company's own AI account billed more than Rovara reserved for a call, so Rovara paused this project's use of that account for up to 24 hours. No spending limit was reached. Choose Continue to resume once the pause ends.", short: "your own AI account is paused" },
 customer_source_held: { cause: "A call on your company's own AI account was billed in a way Rovara did not reserve for, so Rovara paused this project's use of that account until Rovara's team clears it. No spending limit was reached. Choose Continue to resume once it is cleared.", short: "your own AI account is paused" },
};

/** The view Code sends for these stops: fixer `requester`, the action is Continue (`step.retry`), no link and no incidentRef. */
function sourceView(state: SourceState, who: "you" | "role"): OneTaskView {
 const { cause, short } = SOURCE[state];
 const stop = { code: "COMPANY_LIMIT_REACHED", params: { state }, cause, short, fixer: "requester", action: CONTINUE };
 const read = parseTaskView({ ...VIEWS["stopped-admin"], stage: "build", status: "stopped", move: who === "you" ? { who: "you" } : { who: "role", role: "the person who asked" }, headline: `Stopped: ${short}.`, stop, secondary: [CLOSE] });
 if (read === undefined) throw new Error(`${state} does not read`);
 return read;
}

describe.each(Object.keys(SOURCE) as SourceState[])("a stop on the company's own AI account: %s", state => {
 const { cause, short } = SOURCE[state];
 it("says the cause and the short, with no spending limit named and no retry or reference words", () => {
  draw(sourceView(state, "you"));
  expect(text(screen.getByTestId("task-view-status"))).toMatch(`Stopped · ${short}`);
  expect(text(box())).toMatch(`Stopped: ${short}`);
  const stop = screen.getByTestId("task-view-stop");
  expect(stop.dataset["code"]).toBe("COMPANY_LIMIT_REACHED");
  expect(text(stop)).toMatch(cause);
  expect(text(stop)).toMatch("No spending limit was reached.");
  expect(text(stop)).toMatch("Who can fix it: you.");
  expect(text(stop)).not.toMatch(/retries first|send us the reference|Reference|company limit|monthly/u);
 });
 it("has no link to Spending limits, whoever reads it", () => {
  draw(sourceView(state, "you"));
  expect(within(box()).queryByRole("button", { name: "Open spending limits" })).toBeNull();
  expect(text(box())).not.toMatch(/Open spending limits|Spending limits/u);
  cleanup();
  draw(sourceView(state, "role"));
  expect(text(screen.getByTestId("task-view-stop"))).toMatch("Who can fix it: the person who asked.");
  expect(within(box()).queryByRole("button", { name: "Open spending limits" })).toBeNull();
 });
 it("offers Continue, and pressing it posts the step's retry", async () => {
  const fake = draw(sourceView(state, "you"));
  fireEvent.click(within(box()).getByRole("button", { name: "Continue" }));
  await waitFor(() => { expect(pressed(fake).map(request => request.path)).toEqual([`/v1/app/sessions/${SESSION}/actions/step.retry`]); });
 });
});

describe("fixerWords: the company's own AI account stops", () => {
 it("never promises a retry or a reference", () => {
  expect(fixerWords("requester", { who: "you" }, { code: "COMPANY_LIMIT_REACHED" })).toBe("you");
  expect(fixerWords("requester", { who: "role", role: "the person who asked" }, { code: "COMPANY_LIMIT_REACHED" })).toBe("the person who asked");
 });
});
