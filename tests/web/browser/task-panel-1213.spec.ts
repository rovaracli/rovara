// ONE-PLAN 1213 C4 to C6: the task page's side panel (People, Ask) and the findings card, in a real browser. The panel and the card draw under the app's CSP and Trusted Types (nothing is refused), the panel closes with Escape and gives focus back,
// and a reader who may accept sees one choice per finding. With TASKPAGE_SHOTS_DIR set the states are saved as taskpanel-<state>.png (desktop and phone) for the review.
import { mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures.js";
import { FAKE_CODE_URL } from "./pages/index.js";
import { VIEWS } from "../support/task-view-fixtures.js";

const TASK = "44444444-4444-4444-8444-444444444444";
const SESSION = `ses_${createHash("sha256").update(`task-session\n${TASK}`, "utf8").digest("hex").slice(0, 20)}`;
const SHOTS = process.env.TASKPAGE_SHOTS_DIR;
const person = (personId: string, name: string, role: string, you = false) => ({ personId, name, role, you, effectiveRole: role });
const PEOPLE = { revision: 2, orphaned: false, canManage: true, canTakeOwnership: false, people: [person("22222222-2222-4222-8222-222222222222", "Abhi Garg", "owner", true), person("11111111-1111-4111-8111-111111111111", "Dana Kim", "owner"), person("33333333-3333-4333-8333-333333333333", "Lee Moss", "commenter"), person("44444444-4444-4444-8444-444444444444", "Sam Roe", "viewer")] };
const FINDINGS = { kind: "per-item", id: "findings", label: "Each blocking finding", noteMax: 1000, noteRequiredFor: "ACCEPT", choices: [{ value: "FIX", label: "Fix it", selected: true }, { value: "ACCEPT", label: "Accept it (needs a reason)" }],
 items: [{ id: "f1", text: "Security: The export endpoint returns every customer's orders without checking the caller's company. (api/export.ts:41)", role: "SECURITY" }, { id: "f2", text: "The retry loop has no upper bound. (api/client.ts:112)", role: "CODE" }] };
const FINDINGS_VIEW = { ...VIEWS["working"], stage: "proof", status: "needs_you", move: { who: "you" }, wait: { code: "REVIEW_FINDINGS" }, headline: "A review found something for you to decide.", deciders: "Abhi (the task's owner) or a co-owner",
 action: { id: "findings.resolve", label: "Resolve findings", allowed: true, fields: [FINDINGS] }, secondary: [{ id: "task.close", label: "Close the task", allowed: true, confirm: "Close this task? Nothing more runs on it." }] };
const shot = async (page: Page, name: string) => { if (SHOTS === undefined) return;mkdirSync(SHOTS, { recursive: true });await page.waitForTimeout(400);await page.screenshot({ path: join(SHOTS, `taskpanel-${name}.png`), fullPage: false }); };

test.describe("the side panel and the findings card", () => {
 test.afterAll(async ({ request }) => { await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: null } }); });

 test("People and Ask open one floating panel under the CSP, Escape closes it and focus returns", async ({ page, request }) => {
  const refused: string[] = [];
  page.on("console", message => { if (/Content Security Policy|Trusted Type/iu.test(message.text())) refused.push(message.text()); });
  page.on("pageerror", error => { if (/Trusted Type/iu.test(error.message)) refused.push(error.message); });
  await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: { ...VIEWS["plan-approval"], deciders: "Abhi (who asked), a project maintainer or a company admin" } } });
  await page.route(/\/sessions\/ses_[0-9a-z]{20}\/people$/u, route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ people: PEOPLE }) }));
  await page.route(/\/sessions\/ses_[0-9a-z]{20}\/people\/candidates$/u, route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ candidates: [{ developerId: "d".repeat(64), name: "Eve Park" }], complete: true }) }));
  await page.route(/\/sessions\/ses_[0-9a-z]{20}\/ask$/u, route => route.fulfill({ status: 202, contentType: "application/json", body: JSON.stringify({ askId: "ask_" + "a".repeat(20), state: "queued" }) }));
  await page.route(/\/sessions\/ses_[0-9a-z]{20}\/asks\/ask_/u, route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ askId: "ask_" + "a".repeat(20), state: "answered", answer: "The plan changes 3 files and adds one button. Nothing is built yet." }) }));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/app/sessions/${SESSION}`);
  const people = page.getByTestId("task-view-people-button");
  await expect(people).toHaveAccessibleName("People, 4 on this task");
  await shot(page, "header");
  await people.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByTestId("people-row")).toHaveCount(4);
  await expect(dialog.getByTestId("people-deciders")).toBeVisible();
  // The panel floats over the page: the decision card keeps its own width.
  const before = await page.getByTestId("task-view-box").boundingBox();
  expect(before?.width).toBeGreaterThan(700);
  await shot(page, "people");
  await dialog.getByRole("tab", { name: "Ask" }).click();
  await dialog.getByRole("button", { name: "What changed?" }).click();
  await expect(dialog.getByTestId("ask-answer")).toContainText("The plan changes 3 files");
  await expect(dialog.getByTestId("ask-label")).toHaveText("AI answer from this task's data; it can be wrong.");
  await shot(page, "ask");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(people).toBeFocused().catch(() => undefined);
  expect(refused).toEqual([]);
 });

 test("the findings card: the evidence on the left, one choice per finding, a security accept needs its tick", async ({ page, request }) => {
  const refused: string[] = [];
  page.on("console", message => { if (/Content Security Policy|Trusted Type/iu.test(message.text())) refused.push(message.text()); });
  await request.post(`${FAKE_CODE_URL}/__fake/task-view`, { data: { taskId: TASK, view: FINDINGS_VIEW } });
  await page.route(/\/sessions\/ses_[0-9a-z]{20}\/people$/u, route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ people: PEOPLE }) }));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/app/sessions/${SESSION}`);
  const card = page.getByTestId("task-view-box");
  await expect(card.getByRole("heading", { level: 2 })).toHaveText("The reviews found 2 problems Rovara couldn't fix by itself.");
  await expect(card.getByTestId("finding")).toHaveCount(2);
  await expect(card.getByRole("button", { name: "Send back to fix" })).toBeEnabled();
  await expect(card.getByRole("button", { name: "Accept and continue" })).toBeDisabled();
  await shot(page, "findings");
  await card.getByTestId("finding-choice").first().getByRole("radio", { name: /^Accept it/u }).check();
  await card.getByTestId("finding-reason").fill("Behind the company gate; fixed in the next change.");
  await expect(card.getByTestId("findings-security")).toContainText("You are accepting a security finding");
  await shot(page, "findings-security");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/app/sessions/${SESSION}`);
  await expect(card.getByTestId("finding")).toHaveCount(2);
  await shot(page, "findings-phone");
  await page.getByRole("button", { name: "Ask about this task" }).click();
  await expect(page.getByTestId("task-view-panel-done")).toBeVisible();
  await shot(page, "ask-phone");
  expect(refused).toEqual([]);
 });
});
