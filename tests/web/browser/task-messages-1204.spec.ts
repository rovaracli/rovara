import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { PROJECT, ProjectPage, SessionPage } from "./pages/index.js";

// Batch 1204AE: a person messages Rovara while it builds. On the pretend Code (which has no messages route yet) the page is given a Code that takes them: the task read carries `messages` and the messages route answers.
// The box sits under the activity; a message shows "Sent" and then "Seen hh:mm" with where it came from; Stop is its own button in the Now bar and asks first.

/** Screens are kept when UX_SHOTS names a folder. */
async function shot(page: Page, name: string): Promise<void> {
  const dir = process.env["UX_SHOTS"];
  if (dir === undefined) return;
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`) });
}

interface Sent { messageId: string; source: string; author: { developerId: string; name: string }; text: string; at: string; state: string; seenAt?: string }
/** Makes the session read a running task whose Code lists `messages`, and takes the box's messages (kept in `sent`). */
async function codeWithMessages(page: Page, options: { supported: boolean; canMessage?: boolean; stop?: boolean }): Promise<{ sent: Sent[]; posts: () => string[]; asked: () => string[]; stops: () => number }> {
  const sent: Sent[] = [], posts: string[] = [], asked: string[] = [];
  let stops = 0;
  await page.route(/\/sessions\/ses_[0-9a-z]{20}$/u, async (route) => {
    if (route.request().method() !== "GET") { await route.continue(); return; }
    const response = await route.fetch(), body = await response.json() as { session: { status: string; step?: string; you: { owner: boolean; actions: string[] }; body: { kind: string; task: Record<string, unknown> } } };
    body.session.status = "running";
    body.session.step = "Coding";
    // Code's per-viewer answers: Stop is in the session's actions only for who may stop it, and `canMessage` says who may write.
    body.session.you.actions = options.stop === false ? body.session.you.actions.filter(action => action !== "stop") : [...new Set([...body.session.you.actions, "stop"])];
    body.session.body.task["status"] = "RUNNING";
    if (options.supported) body.session.body.task["messages"] = sent;
    if (options.supported && options.canMessage !== undefined) body.session.body.task["canMessage"] = options.canMessage;
    await route.fulfill({ response, json: body });
  });
  await page.route(/\/sessions\/ses_[0-9a-z]{20}\/task-messages$/u, async (route) => {
    const request = route.request();
    asked.push(request.method());
    const input = request.postDataJSON() as { text: string };
    posts.push(input.text);
    const message: Sent = { messageId: `msg_${String(sent.length + 1)}`, source: "web", author: { developerId: "dev", name: "You" }, text: input.text, at: new Date().toISOString(), state: "sent" };
    sent.push(message);
    await route.fulfill({ status: 201, json: { message } });
  });
  await page.route(/\/sessions\/ses_[0-9a-z]{20}\/stop$/u, async (route) => { stops += 1; await route.fulfill({ status: 200, json: {} }); });
  return { sent, posts: () => posts, asked: () => asked, stops: () => stops };
}

async function openRunningTask(page: Page, title: string): Promise<SessionPage> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await new ProjectPage(page).open(PROJECT);
  await new ProjectPage(page).startWork(title);
  await expect(page.getByTestId("session-stream")).toBeVisible();
  return new SessionPage(page);
}

test("no message box while this Code takes no messages", async ({ page }) => {
  const code = await codeWithMessages(page, { supported: false });
  await openRunningTask(page, `No messages yet ${String(Date.now())}`);
  await expect(page.getByTestId("session-dock").getByRole("button", { name: /^Stop/u })).toBeVisible();
  await expect(page.getByRole("form", { name: "Message Rovara" })).toHaveCount(0);
  // An older install (no `messages` on the task read) is not asked anything: no request of any kind reached the task-messages route.
  expect(code.asked()).toEqual([]);
  await shot(page, "1-no-box-when-unsupported");
});

test("a message goes to Rovara, shows Sent and then Seen; Stop is separate and asks first", async ({ page }) => {
  const code = await codeWithMessages(page, { supported: true, canMessage: true });
  await openRunningTask(page, `Message during build ${String(Date.now())}`);
  const box = page.getByRole("form", { name: "Message Rovara" });
  await expect(box).toBeVisible();
  await expect(box.getByPlaceholder("Tell Rovara something. It reads this at its next step.")).toBeVisible();
  await expect(box.getByTestId("message-size")).toHaveText("0 / 2,000");
  // The box sits under the activity (the story), and Stop is in the Now bar, not in the box.
  const activity = page.getByTestId("session-stream-log"), boxAt = await box.boundingBox(), activityAt = await activity.boundingBox();
  expect(boxAt!.y).toBeGreaterThan(activityAt!.y);
  const stop = page.getByTestId("session-dock").getByRole("button", { name: /^Stop/u });
  await expect(stop).toBeVisible();
  await expect(box.getByRole("button", { name: /stop/iu })).toHaveCount(0);
  await shot(page, "owner-view");

  await box.getByPlaceholder("Tell Rovara something. It reads this at its next step.").fill("Use the new retry helper.");
  await expect(box.getByTestId("message-size")).toHaveText("25 / 2,000");
  await box.getByRole("button", { name: "Send message" }).click();
  const line = activity.locator("li[data-kind='sent-message']", { hasText: "Use the new retry helper." });
  await expect(line.getByTestId("message-state")).toHaveText("Sent");
  expect(code.posts()).toEqual(["Use the new retry helper."]);
  expect(code.stops()).toBe(0);
  await shot(page, "3-message-sent");

  // Rovara reads it at its next step: Code's read now says seen.
  code.sent[0]!.state = "seen";
  code.sent[0]!.seenAt = "2026-12-05T21:14:00.000Z";
  await page.reload();
  await expect(activity.locator("li[data-kind='sent-message']", { hasText: "Use the new retry helper." }).getByTestId("message-state")).toHaveText(/^Seen \d\d:\d\d$/u);
  await shot(page, "4-message-seen");

  // Stop asks first, then goes through the page's own Stop.
  await page.getByTestId("session-dock").getByRole("button", { name: /^Stop/u }).click();
  await expect(page.getByRole("dialog", { name: "Stop this session?" })).toBeVisible();
  expect(code.stops()).toBe(0);
  await shot(page, "5-stop-confirmation");
  await page.getByRole("button", { name: "Stop this task" }).click();
  await expect.poll(() => code.stops()).toBe(1);
});

test("messages from Slack and Linear, and one that waits for the next step, read in the story", async ({ page }) => {
  const code = await codeWithMessages(page, { supported: true, canMessage: true });
  code.sent.push(
    { messageId: "msg_a", source: "slack", author: { developerId: "s", name: "Sam" }, text: "Please keep the old endpoint.", at: "2026-12-05T21:10:00.000Z", state: "seen", seenAt: "2026-12-05T21:14:00.000Z" },
    { messageId: "msg_b", source: "linear", author: { developerId: "l", name: "Eve" }, text: "Also update the docs.", at: "2026-12-05T21:11:00.000Z", state: "sent" },
  );
  (code.sent[1] as Sent & { detail?: string }).detail = "A step started without it: its prompt was full.";
  await openRunningTask(page, `Sources ${String(Date.now())}`);
  const activity = page.getByTestId("session-stream-log");
  await expect(activity.locator("li[data-kind='sent-message']", { hasText: "Please keep the old endpoint." }).getByTestId("message-source")).toContainText("from Slack");
  await expect(activity.locator("li[data-kind='sent-message']", { hasText: "Also update the docs." }).getByTestId("message-source")).toContainText("from Linear");
  await expect(activity.locator("li[data-kind='sent-message']", { hasText: "Also update the docs." }).getByTestId("message-state")).toHaveText("Waiting: Rovara reads it at the next step");
  await shot(page, "6-sources-and-waiting");
});

test("a viewer reads the messages with no box and no Stop, and a quiet line says who can write", async ({ page }) => {
  const code = await codeWithMessages(page, { supported: true, canMessage: false, stop: false });
  code.sent.push({ messageId: "msg_v", source: "slack", author: { developerId: "s", name: "Sam" }, text: "Please keep the old endpoint.", at: "2026-12-05T21:10:00.000Z", state: "seen", seenAt: "2026-12-05T21:14:00.000Z" });
  await openRunningTask(page, `Viewer ${String(Date.now())}`);
  const activity = page.getByTestId("session-stream-log");
  await expect(activity.locator("li[data-kind='sent-message']", { hasText: "Please keep the old endpoint." })).toBeVisible();
  await expect(page.getByTestId("message-read-only")).toHaveText("Only the task owner and People owners can message Rovara.");
  await expect(page.getByRole("form", { name: "Message Rovara" })).toHaveCount(0);
  await expect(page.getByPlaceholder("Tell Rovara something. It reads this at its next step.")).toHaveCount(0);
  await expect(page.getByTestId("session-dock").getByRole("button", { name: /^Stop/u })).toHaveCount(0);
  expect(code.asked()).toEqual([]);
  await shot(page, "viewer-view");
});
