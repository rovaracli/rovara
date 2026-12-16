// @vitest-environment jsdom
// Batch A+B (Cloud side of Rovara Code #2230, #2231, #2232):
//   B5: a stop of the company's OWN AI account on the task page. The project's pause has Continue only where Code's view lets this reader clear it (a company owner or admin: the press goes through Code's action door,
//       `step.retry`, which clears the pause through the broker); anyone else is told to ask a company owner or admin and nothing is sent. The held pause says Rovara's team will clear it.
//   B3: the staff emergency stop on Start (503 with `error.stop.limit = "install_paused"`) is said in its own words, never as a spending limit.
//   L2: "Spent" is real spend only; a pending estimate is its own line ("Estimate pending: $X (not counted as spent)"), never added to Spent.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { INSTALL_PAUSED_WORDS } from "@preplabsai/rovara-contracts/stop-reason";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ApiError, apiError } from "../../packages/ui/src/api/errors.js";
import { createCodeApi, isInstallPaused } from "../../packages/ui/src/api/code.js";
import { estimatePendingWords, readEstimatePending } from "../../packages/ui/src/api/task-view.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { OWN_ACCOUNT_STOP_WORDS, ownAccountStopLine } from "../../packages/ui/src/screens/task-view/words.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "b".repeat(20);
const NOW = new Date("2026-12-16T20:00:00.000Z");
const CLOSE = { id: "task.close", label: "Close the task", allowed: true, confirm: "Close this task? Nothing more runs on it." };
/** Code's words at B5 (customer-source-stop.ts, typed-stop-words.ts at Code #2230/#2231). */
const SOURCE_CAUSE = "A call on your company's own AI account cost more than the most Rovara reserved for it, so Rovara paused this project's use of that account until a company owner or admin chooses Continue. No spending limit was reached. An owner or admin can choose Continue to resume.";
const HELD_CAUSE = "A call on your company's own AI account was billed in a way Rovara did not reserve for, so Rovara paused this project's use of that account until Rovara's team clears it. No spending limit was reached. Choose Continue to resume once it is cleared.";
const ASK_ADMIN = "Ask a company owner or admin to choose Continue.";

type Reader = "admin" | "member";
/** The view Code's task view builds at B5 for a project's paused own AI account: fixer admin, Continue (`step.retry`) allowed for a company owner or admin, locked with Code's ask for anyone else. */
function sourceView(reader: Reader): OneTaskView {
 const action = reader === "admin" ? { id: "step.retry", label: "Continue", allowed: true } : { id: "step.retry", label: "Continue", allowed: false, whyNot: ASK_ADMIN };
 const stop = { code: "COMPANY_LIMIT_REACHED", params: { state: "customer_source" }, cause: SOURCE_CAUSE, short: "your own AI account is paused", fixer: "admin", action };
 const read = parseTaskView({ ...VIEWS["stopped-admin"], stage: "build", status: "stopped", move: reader === "admin" ? { who: "you" } : { who: "role", role: "an admin" }, headline: "Stopped: your own AI account is paused.", stop, secondary: [CLOSE] });
 if (read === undefined) throw new Error("the source view does not read");
 return read;
}
function heldView(): OneTaskView {
 const stop = { code: "COMPANY_LIMIT_REACHED", params: { state: "customer_source_held" }, cause: HELD_CAUSE, short: "your own AI account is paused", fixer: "requester", action: { id: "step.retry", label: "Continue", allowed: true } };
 const read = parseTaskView({ ...VIEWS["stopped-admin"], stage: "build", status: "stopped", move: { who: "you" }, headline: "Stopped: your own AI account is paused.", stop, secondary: [CLOSE] });
 if (read === undefined) throw new Error("the held view does not read");
 return read;
}

function draw(shown: OneTaskView, answer: (request: ApiRequest) => ApiResponse = () => ({ status: 200, body: {} })) {
 const fake = fakeHost(async request => answer(request)), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: NOW })))));
 return fake;
}
const text = (element: Element | null | undefined): string => element?.textContent ?? "";
const posts = (fake: ReturnType<typeof fakeHost>) => fake.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST");

describe("B5: the stop of the company's own AI account on the task page", () => {
 it("a company owner or admin reads that their Continue clears the pause, and Continue goes through the action door (step.retry)", async () => {
  const fake = draw(sourceView("admin"));
  const stop = screen.getByTestId("task-view-stop");
  expect(text(stop)).toMatch("No spending limit was reached.");
  expect(text(screen.getByTestId("task-view-own-account-stop"))).toBe(OWN_ACCOUNT_STOP_WORDS.adminContinues);
  fireEvent.click(within(screen.getByTestId("task-view-box")).getByRole("button", { name: "Continue" }));
  await waitFor(() => { expect(posts(fake).map(request => request.path)).toEqual([`/v1/app/sessions/${SESSION}/actions/step.retry`]); });
 });
 it("a member is told to ask a company owner or admin, and pressing the locked Continue sends nothing", async () => {
  const fake = draw(sourceView("member"));
  expect(text(screen.getByTestId("task-view-own-account-stop"))).toBe(ASK_ADMIN);
  const button = within(screen.getByTestId("task-view-box")).getByRole("button", { name: "Continue" });
  fireEvent.click(button);
  await new Promise(resolve => setTimeout(resolve, 20));
  expect(posts(fake)).toEqual([]);
 });
 it("the held pause says Rovara's team will clear it, and never says an owner or admin can", () => {
  draw(heldView());
  expect(text(screen.getByTestId("task-view-own-account-stop"))).toBe("Rovara's team will clear this.");
  expect(text(screen.getByTestId("task-view-stop"))).not.toMatch(OWN_ACCOUNT_STOP_WORDS.adminContinues);
 });
 it("Continue is offered only where Code's view allows it (the continuable flag), and no other stop gets the line", () => {
  expect(ownAccountStopLine({ code: "COMPANY_LIMIT_REACHED", params: { state: "customer_source" }, action: { id: "step.retry", allowed: true } })).toBe(OWN_ACCOUNT_STOP_WORDS.adminContinues);
  expect(ownAccountStopLine({ code: "COMPANY_LIMIT_REACHED", params: { state: "customer_source" }, action: { id: "step.retry", allowed: false } })).toBe(OWN_ACCOUNT_STOP_WORDS.askAdmin);
  // Not a Continue (a link, or Code sent none): the reader cannot clear it here, so they are told whom to ask.
  expect(ownAccountStopLine({ code: "COMPANY_LIMIT_REACHED", params: { state: "customer_source" }, action: { id: "link.fix", allowed: true } })).toBe(OWN_ACCOUNT_STOP_WORDS.askAdmin);
  expect(ownAccountStopLine({ code: "COMPANY_LIMIT_REACHED", params: { state: "customer_source_held" }, action: { id: "step.retry", allowed: true } })).toBe(OWN_ACCOUNT_STOP_WORDS.held);
  for (const state of ["org", "project", "member", "company_day", "upkeep", "budget", "not_set", "price_rose", undefined]) expect(ownAccountStopLine({ code: "COMPANY_LIMIT_REACHED", params: state === undefined ? {} : { state } })).toBeUndefined();
  expect(ownAccountStopLine({ code: "AI_NOT_SET_UP", params: { state: "customer_source" } })).toBeUndefined();
  expect(ownAccountStopLine(undefined)).toBeUndefined();
 });
});

describe("B3: the staff emergency stop on Start is its own words, never a spending limit", () => {
 const refusal = (status: number, body: unknown) => fakeHost(async request => request.method === "POST" && request.path.endsWith("/code") ? { status, body } : { status: 200, body: { notices: [], next: "settled" } });
 it("reads the typed stop on a refusal by shape only", () => {
  expect(apiError(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "m", stop: { limit: "install_paused" } } }, "https://cell.example").stop).toEqual({ limit: "install_paused" });
  expect(apiError(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "m", stop: { limit: "Not A Kind!" } } }, "https://cell.example").stop).toBeUndefined();
  expect(apiError(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "m", stop: "install_paused" } }, "https://cell.example").stop).toBeUndefined();
  expect(apiError(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "m" } }, "https://cell.example").stop).toBeUndefined();
 });
 it("a 503 with stop install_paused keeps Code's maintenance words as sent, with no limit or spending in them", async () => {
  const fake = refusal(503, { error: { code: "RUNTIME_UNAVAILABLE", message: INSTALL_PAUSED_WORDS, stop: { limit: "install_paused" } } });
  const failure = await createCodeApi(fake.host).startCode("payments", "Fix the CSV export", crypto.randomUUID()).catch((error: unknown) => error);
  expect(failure).toBeInstanceOf(ApiError);
  expect(isInstallPaused(failure as ApiError)).toBe(true);
  expect((failure as ApiError).message).toBe(INSTALL_PAUSED_WORDS);
  expect((failure as ApiError).message).not.toMatch(/limit|spend|budget/iu);
  expect((failure as ApiError).status).toBe(503);
 });
 it("a plain 503 with no typed stop keeps the generic words (the emergency stop is never guessed from a status)", async () => {
  const fake = refusal(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "Something broke." } });
  const failure = await createCodeApi(fake.host).startCode("payments", "Fix the CSV export", crypto.randomUUID()).catch((error: unknown) => error) as ApiError;
  expect(isInstallPaused(failure)).toBe(false);
  expect(failure.message).toBe("Rovara can't start work right now. Try again shortly.");
 });
});

describe("L2: Spent is real spend; a pending estimate is its own line and never added", () => {
 const withEstimate = (usd: number | undefined) => (request: ApiRequest): ApiResponse => request.path === `/v1/app/sessions/${SESSION}/estimate-pending` ? { status: 200, body: usd === undefined ? {} : { estimatePendingUsd: usd } } : { status: 200, body: {} };
 it("shows the estimate on its own line, and the money line keeps the real spend ($0.31), never $0.31 + $0.29", async () => {
  const view = parseTaskView(VIEWS["stopped-admin"])!;
  expect(view.cost?.spentUsd).toBe(0.31);
  draw(view, withEstimate(0.29));
  const line = await screen.findByTestId("task-view-estimate-pending");
  expect(text(line)).toBe("Estimate pending: $0.29 (not counted as spent)");
  const page = text(screen.getByTestId("task-view"));
  expect(page).toMatch("$0.31 of $5.00");
  expect(page).not.toMatch("$0.60");
 });
 it("draws no estimate line when Code sends none", async () => {
  const fake = draw(parseTaskView(VIEWS["stopped-admin"])!, withEstimate(undefined));
  await waitFor(() => { expect(fake.request.mock.calls.some(([request]) => request.path.endsWith("/estimate-pending"))).toBe(true); });
  await new Promise(resolve => setTimeout(resolve, 10));
  expect(screen.queryByTestId("task-view-estimate-pending")).toBeNull();
 });
 it("never asks for the estimate when the view shows no money (a reader who may not see it)", async () => {
  const { cost: _cost, ...noCost } = VIEWS["stopped-admin"] as Record<string, unknown>; void _cost;
  const fake = draw(parseTaskView(noCost)!, withEstimate(1));
  await new Promise(resolve => setTimeout(resolve, 20));
  expect(fake.request.mock.calls.some(([request]) => request.path.endsWith("/estimate-pending"))).toBe(false);
  expect(screen.queryByTestId("task-view-estimate-pending")).toBeNull();
 });
 it("reads the answer tolerantly: zero, negative, text or a failed read is no estimate", async () => {
  for (const body of [{}, { estimatePendingUsd: 0 }, { estimatePendingUsd: -1 }, { estimatePendingUsd: "1" }, null]) {
   const fake = fakeHost(async () => ({ status: 200, body }));
   expect(await readEstimatePending(fake.host, SESSION)).toBeUndefined();
  }
  expect(await readEstimatePending(fakeHost(async () => ({ status: 503, body: {} })).host, SESSION)).toBeUndefined();
  expect(await readEstimatePending(fakeHost(async () => { throw new Error("offline"); }).host, SESSION)).toBeUndefined();
  expect(estimatePendingWords(9.2061)).toBe("Estimate pending: $9.21 (not counted as spent)");
 });
});
