// @vitest-environment jsdom
// Batch 1204AG (website): comments on requirements, design and plan; Rovara reads review comments on Request changes (Code API 1.27, Rovara-Code #1886). Each test below fails without its change.
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import type { ApiResponse } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { readCommentView } from "../../packages/ui/src/api/work.js";
import { COMMENT_KIND_WORDS, anchorFor, commentsOn, COMMENTS_ARE_NOTES, COMMENTS_GO_TO_ROVARA, COMMENTS_READ_ONLY, commentKindLabel, commentStanding, handledWords, reviewWaiting } from "../../packages/ui/src/screens/session/plan-comment.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

beforeEach(() => { localStorage.clear(); });
const at = "2026-10-23T12:00:00.000Z";
const art = (...types: string[]) => types.map((type, index) => ({ id: type + "-1", type, version: 1, sha256: String(index).repeat(64), producer: "planner", objectKey: "fixtures/" + type + ".md", createdAt: at }));
const claim = (id: string, then: string) => ({ id, title: then, criteria: [{ id, when: "", then, taskIds: [] }] });
const REQUIREMENTS = { version: 1, approved: true, summary: { headline: "What you asked for", checks: [] }, requirements: [claim("1", "Retries are bounded"), claim("2", "A payment is never charged twice")], tasks: [], questions: [] };
const DESIGN = { version: 1, approved: true, summary: { headline: "Retry with a growing wait", checks: [] }, requirements: [claim("1", "A retry waits longer each time")], tasks: [], questions: [] };
const PLAN = { version: 2, approved: false, summary: { headline: "Retry failed payments", checks: [] }, requirements: [claim("1", "Payments that time out are retried"), claim("3", "Retries stop after three tries")], tasks: [], questions: [] };
type Role = "owner" | "commenter" | "viewer" | "other" | undefined;
type Raw = Record<string, unknown>;
const comment = (id: string, over: Raw = {}): Raw => ({ commentId: id, document: "plan", author: { name: "Sam" }, text: "Say how long", at, rev: 1, resolved: false, anchor: "claim:1", version: 2, ...over });

interface Options { stage?: string; design?: Raw; role?: Role; comments?: Raw[]; waiting?: boolean; list?: () => ApiResponse; post?: (path: string, body: unknown) => ApiResponse | Promise<ApiResponse> }
function mountRail(options: Options = {}) {
 const live = workspaceFixture({ status: "running", step: "Plan review" }, { workflow: { ...workspaceWorkflow(), stage: options.stage ?? "PLAN_REVIEW", state: options.waiting === false ? "RUNNING" : "WAITING", artifacts: art("requirements", "design", "plan") } });
 const comments = [...(options.comments ?? [])], sent: Array<{ path: string; body: unknown }> = [];
 const f = fakeHost(async r => {
  const path = r.path.split("?", 1)[0]!;
  if (r.method === "POST") {
   sent.push({ path, body: r.body });
   if (options.post !== undefined) return options.post(path, r.body);
   const body = r.body as Raw;
   if (path.endsWith("/resolve")) {
    const id = path.split("/").at(-2)!, found = comments.find(entry => entry["commentId"] === id)!;
    found["resolved"] = body["resolved"] === true;
    return { status: 200, body: { comment: found } };
   }
   const made = comment("new-" + String(comments.length), { document: body["document"], text: body["text"], anchor: body["anchor"], author: { name: "You" }, kind: "review", version: 2 });
   comments.push(made);
   return { status: 201, body: { comment: made } };
  }
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (path.endsWith("/activity") || path.endsWith("/messages")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (path.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (path === "/v1/app/decisions") return { status: 404, body: {} };
  if (path.endsWith("/documents/requirements")) return { status: 200, body: REQUIREMENTS };
  if (path.endsWith("/documents/design")) return { status: 200, body: options.design ?? DESIGN };
  if (path.endsWith("/documents/plan")) return { status: 200, body: PLAN };
  if (path.endsWith("/comments")) return options.list?.() ?? { status: 200, body: { comments, ...(options.role === undefined ? {} : { you: { role: options.role } }) } };
  if (path.endsWith("/evidence")) return { status: 200, body: { items: [] } };
  return { status: 200, body: { session: live } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, sent, comments, close() { ui.unmount();router.dispose();query.clear(); } };
}
async function open(name: string) {
 fireEvent.click(within(await screen.findByTestId("stage-row")).getByRole("tab", { name: new RegExp("^" + name, "u") }));
 const rail = await screen.findByRole("complementary", { name: "About this session" });
 return within(rail).findByRole("region", { name });
}
const TASK = "11111111-1111-4111-8111-111111111111";
const NEW_DESIGN: Raw = { ...DESIGN, approved: false, requirements: [claim("1", "Retries are bounded"), claim("2", "A payment is never charged twice")], design: {
 approach: "A retry loop wraps the charge call.", changes: [{ area: "repo/shop/src/retry.ts", change: "Adds the retry loop.", why: "It is the behaviour asked for." }], interfaces: [{ what: "charge() options", change: "Takes a retry limit." }],
 alternatives: [{ option: "Retry in the queue worker", whyNot: "It retries charges the caller gave up on." }], risks: [{ risk: "A slow gateway holds a retry open.", mitigation: "Each try has a timeout." }],
 covers: [{ requirementId: "1", how: "The loop retries." }, { requirementId: "2", how: "A key stops a second charge." }] } };

describe("what the website reads from Code API 1.27 comments", () => {
 it("keeps version, kind and handled, drops a kind or outcome it does not know, and reads a list from an older Code that sends none", () => {
  const view = readCommentView({ you: { role: "owner" }, comments: [
   comment("a", { kind: "review", handled: { outcome: "not_changed", reason: "Out of scope", version: 3 } }), comment("b", { kind: "shout", handled: { outcome: "maybe", reason: "x", version: 3 } }), comment("c", { version: undefined }),
  ] });
  expect(view.role).toBe("owner");
  expect(view.comments[0]).toMatchObject({ kind: "review", version: 2, handled: { outcome: "not_changed", reason: "Out of scope", version: 3 } });
  expect(view.comments[1]!.kind).toBeUndefined();
  expect(view.comments[1]!.handled).toBeUndefined();
  expect(view.comments[2]).toMatchObject({ commentId: "c" });
  expect(readCommentView({ comments: [] }).role).toBeUndefined();
  expect(readCommentView({ comments: [], you: { role: "emperor" } }).role).toBeUndefined();
 });
 it("words Rovara's answer and the standing of the reader", () => {
  expect(handledWords({ outcome: "changed", reason: "", version: 2 })).toBe("Changed in v2");
  expect(handledWords({ outcome: "not_changed", reason: "The retry cap is on purpose", version: 2 })).toBe("Not changed: The retry cap is on purpose");
  expect(handledWords({ outcome: "not_answered", reason: "", version: 2 })).toBe("Not answered");
  expect(commentStanding({ role: "owner", approved: false }).goesToRovara).toBe(true);
  expect(commentStanding({ role: "commenter", approved: false, waiting: true }).goesToRovara).toBe(true);
  expect(commentStanding({ role: "owner", approved: true }).goesToRovara).toBe(false);
  expect(commentStanding({ role: "owner", approved: false, waiting: false }).goesToRovara).toBe(false);
  expect(commentStanding({ role: "other", approved: false }).goesToRovara).toBe(false);
  expect(commentStanding({ role: undefined, approved: false }).goesToRovara).toBe(false);
 });
});

describe("the anchors Code takes", () => {
 it("a numbered claim goes out as claim:<id>, which is what Code's list names back; anything already named stays, and a thread is found by either form", () => {
  expect(anchorFor("1")).toBe("claim:1");
  expect(anchorFor("2.1.3")).toBe("claim:2.1.3");
  expect(anchorFor("claim:1")).toBe("claim:1");
  expect(anchorFor("document")).toBe("document");
  expect(anchorFor("R1.1")).toBe("R1.1");
  const list = readCommentView({ comments: [comment("a"), comment("b", { anchor: "1" }), comment("c", { anchor: "claim:2" }), comment("d", { document: "design" })] }).comments;
  expect(commentsOn(list, "plan", "1").map(entry => entry.commentId)).toEqual(["a", "b"]);
  expect(commentsOn(list, "plan", "2").map(entry => entry.commentId)).toEqual(["c"]);
 });
});

describe("post, list and resolve in the panels", () => {
 it("a comment on a requirement posts to the task's comments with its document and passage, then the thread shows under the item", async () => {
  const f = mountRail({ role: "owner" });
  const panel = await open("Requirements");
  await waitFor(() => expect(within(panel).getByRole("button", { name: "Comment on 1" })).toBeTruthy());
  fireEvent.click(within(panel).getByRole("button", { name: "Comment on 1" }));
  fireEvent.change(within(panel).getByRole("textbox", { name: "Comment on 1" }), { target: { value: "Say what three means" } });
  fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
  await waitFor(() => expect(f.sent).toHaveLength(1));
  expect(f.sent[0]!.path).toBe("/v1/app/tasks/" + TASK + "/comments");
  expect(f.sent[0]!.body).toMatchObject({ document: "requirements", text: "Say what three means", anchor: "claim:1" });
  await waitFor(() => expect(within(panel.querySelector("[data-requirement='1']") as HTMLElement).getByText(/Say what three means/u)).toBeTruthy());
  f.close();
 });
 it("an owner resolves a comment and opens it again; the press goes to the resolve route", async () => {
  const f = mountRail({ role: "owner", comments: [comment("c-1", { kind: "review" })] });
  const panel = await open("Plan");
  fireEvent.click(await within(panel).findByRole("button", { name: "Resolve the comment by Sam" }));
  await waitFor(() => expect(f.sent).toHaveLength(1));
  expect(f.sent[0]!.path).toBe("/v1/app/tasks/" + TASK + "/comments/c-1/resolve");
  expect(f.sent[0]!.body).toMatchObject({ resolved: true });
  fireEvent.click(await within(panel).findByRole("button", { name: "Unresolve the comment by Sam" }));
  await waitFor(() => expect(f.sent).toHaveLength(2));
  expect(f.sent[1]!.body).toMatchObject({ resolved: false });
  f.close();
 });
});

describe("kind labels, header words and Rovara's answers", () => {
 it("each comment says who reads it: a review is read by Rovara on Request changes, a note is for people", async () => {
  const f = mountRail({ role: "owner", comments: [comment("c-1", { kind: "review" }), comment("c-2", { kind: "note", text: "FYI", anchor: "claim:3" }), comment("c-3", { text: "Older Code", anchor: "claim:3", replyTo: undefined })] });
  const panel = await open("Plan");
  await waitFor(() => expect(within(panel).getAllByTestId("comment-kind")).toHaveLength(2));
  const labels = within(panel).getAllByTestId("comment-kind").map(node => [node.getAttribute("data-kind"), node.textContent]);
  expect(labels).toEqual([["review", COMMENT_KIND_WORDS.review], ["note", COMMENT_KIND_WORDS.note]]);
  expect(COMMENT_KIND_WORDS.review).toBe("Rovara reads this when you request changes");
  expect(COMMENT_KIND_WORDS.note).toBe("Note for people");
  f.close();
 });
 it("while the review is waiting the owner is told comments go to Rovara on Request changes; the same panel says notes for everyone else, after approval, or when the task is not waiting", async () => {
  const owner = mountRail({ role: "owner" });
  expect((await within(await open("Plan")).findByTestId("comment-who-reads-panel")).textContent).toBe(COMMENTS_GO_TO_ROVARA);
  expect(COMMENTS_GO_TO_ROVARA).toBe("Comments here go to Rovara when you press Request changes.");
  // The requirements are approved: a comment there is a note.
  expect((await within(await open("Requirements")).findByTestId("comment-who-reads-panel")).textContent).toBe(COMMENTS_ARE_NOTES);
  expect(COMMENTS_ARE_NOTES).toBe("Comments here are notes for people.");
  owner.close();
  const viewer = mountRail({ role: "other" });
  expect((await within(await open("Plan")).findByTestId("comment-who-reads-panel")).textContent).toBe(COMMENTS_ARE_NOTES);
  viewer.close();
  const idle = mountRail({ role: "commenter", waiting: false });
  expect((await within(await open("Plan")).findByTestId("comment-who-reads-panel")).textContent).toBe(COMMENTS_ARE_NOTES);
  idle.close();
  const people = mountRail({ role: "commenter" });
  expect((await within(await open("Plan")).findByTestId("comment-who-reads-panel")).textContent).toBe(COMMENTS_GO_TO_ROVARA);
  people.close();
 });
 it("a review that is resolved or answered no longer says Rovara reads it on Request changes; a note keeps its label; an earlier version says which", async () => {
  const f = mountRail({ role: "owner", comments: [
   comment("c-1", { kind: "review", resolved: true, text: "Resolved one", handled: { outcome: "changed", reason: "", version: 3 } }),
   comment("c-2", { kind: "review", resolved: true, text: "Person resolved", version: 1 }),
   comment("c-3", { kind: "note", resolved: true, text: "Old note", anchor: "claim:3" }),
   comment("c-4", { kind: "review", text: "Still open", anchor: "claim:3" }),
  ] });
  const panel = await open("Plan");
  await waitFor(() => expect(within(panel).getAllByTestId("comment-kind")).toHaveLength(3));
  expect(within(panel).getAllByTestId("comment-kind").map(node => node.textContent)).toEqual(["On v1", COMMENT_KIND_WORDS.note, COMMENT_KIND_WORDS.review]);
  expect(within(panel).getAllByText(COMMENT_KIND_WORDS.review)).toHaveLength(1);
  f.close();
 });
 it("the label rule and the words 'a review is waiting' come from Code's stage and state, never from the state alone", () => {
  expect(commentKindLabel({ kind: "review", resolved: true })).toBeUndefined();
  expect(commentKindLabel({ kind: "review", resolved: false })).toBe(COMMENT_KIND_WORDS.review);
  expect(commentKindLabel({ kind: "note", resolved: true })).toBe(COMMENT_KIND_WORDS.note);
  expect(commentKindLabel({ kind: undefined, resolved: false })).toBeUndefined();
  expect(reviewWaiting({ stage: "PLAN_REVIEW", state: "WAITING" })).toBe(true);
  expect(reviewWaiting({ stage: "BUILD", state: "WAITING" })).toBe(false);
  expect(reviewWaiting({ stage: "PLAN", state: "WAITING" })).toBe(false);
  expect(reviewWaiting({ stage: "PLAN_REVIEW", state: "RUNNING" })).toBe(false);
  expect(reviewWaiting(undefined)).toBeUndefined();
 });
 it("a task that is waiting for something other than the review does not promise Rovara reads a comment on a document that is not yet approved", async () => {
  const f = mountRail({ role: "owner", stage: "IMPLEMENT" });
  expect((await within(await open("Plan")).findByTestId("comment-who-reads-panel")).textContent).toBe(COMMENTS_ARE_NOTES);
  f.close();
 });
 it("the old sentence that Rovara does not read comments is gone from the box too", async () => {
  const f = mountRail({ role: "owner" });
  const panel = await open("Plan");
  fireEvent.click(await within(panel).findByRole("button", { name: "Comment on 1" }));
  expect(within(panel).getByTestId("comment-who-reads").textContent).toBe(COMMENTS_GO_TO_ROVARA);
  expect(panel.textContent).not.toContain("Rovara does not read them");
  f.close();
 });
 it("after a new version arrives each review comment shows Rovara's answer: changed, not changed with its reason, or not answered", async () => {
  const f = mountRail({ role: "owner", comments: [
   comment("c-1", { kind: "review", version: 1, handled: { outcome: "changed", reason: "", version: 2 }, resolved: true }),
   comment("c-2", { kind: "review", version: 1, anchor: "claim:3", text: "Make it five", handled: { outcome: "not_changed", reason: "Three is the product rule", version: 2 }, resolved: true }),
   comment("c-3", { kind: "review", version: 1, anchor: "claim:3", text: "Log each try", handled: { outcome: "not_answered", reason: "", version: 2 }, resolved: true }),
  ] });
  const panel = await open("Plan");
  await waitFor(() => expect(within(panel).getAllByTestId("comment-handled")).toHaveLength(3));
  expect(within(panel).getAllByTestId("comment-handled").map(node => node.textContent)).toEqual(["Rovara: Changed in v2", "Rovara: Not changed: Three is the product rule", "Rovara: Not answered"]);
  // A comment Rovara handled is not the owner's to resolve again.
  expect(within(panel).queryByRole("button", { name: /^Unresolve/u })).toBeNull();
  f.close();
 });
});

describe("an older Code without comment routes", () => {
 it("a comments read of 501 hides every comment box and says comments are not available here", async () => {
  const f = mountRail({ role: "owner", list: () => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Comments aren't available on this installation yet." } } }) });
  for (const name of ["Requirements", "Design", "Plan"]) {
   const panel = await open(name);
   await waitFor(() => expect(within(panel).getByTestId("comments-unavailable").textContent).toBe("Comments aren't available on this installation yet."));
   expect(within(panel).queryByRole("button", { name: /^Comment on/u })).toBeNull();
   expect(within(panel).queryByTestId("comment-who-reads-panel")).toBeNull();
  }
  f.close();
 });
 it("a 404 does the same", async () => {
  const f = mountRail({ role: "owner", list: () => ({ status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } }) });
  const panel = await open("Plan");
  await waitFor(() => expect(within(panel).getByTestId("comments-unavailable")).toBeTruthy());
  expect(within(panel).queryByRole("button", { name: /^Comment on/u })).toBeNull();
  f.close();
 });
 it("a 404 that is about a comment or a task (Code's NOT_FOUND for a comment that is not there) is not 'not on Code': the boxes stay", async () => {
  const f = mountRail({ role: "owner", post: () => ({ status: 404, body: { error: { code: "NOT_FOUND", message: "no such comment" } } }) });
  const panel = await open("Plan");
  fireEvent.click(await within(panel).findByRole("button", { name: "Comment on 1" }));
  fireEvent.change(within(panel).getByRole("textbox", { name: "Comment on 1" }), { target: { value: "Use jitter" } });
  fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
  await waitFor(() => expect(f.sent.length).toBe(1));
  await waitFor(() => expect(within(panel).getByRole("button", { name: "Send" })).toBeTruthy());
  expect(within(panel).queryByTestId("comments-unavailable")).toBeNull();
  expect(within(panel).getByRole("textbox", { name: "Comment on 1" })).toBeTruthy();
  f.close();
 });
 it("a read answered 404 for the task itself does not say comments are not available on this installation", async () => {
  const f = mountRail({ role: "owner", list: () => ({ status: 404, body: { error: { code: "TASK_NOT_FOUND", message: "no task here that you can see" } } }) });
  const panel = await open("Plan");
  await waitFor(() => expect(within(panel).getAllByRole("button", { name: /^Comment on/u }).length).toBeGreaterThan(0));
  expect(within(panel).queryByTestId("comments-unavailable")).toBeNull();
  f.close();
 });
 it("a post answered 501 saves no unconfirmed record, takes the boxes away and says so", async () => {
  const f = mountRail({ role: "owner", post: () => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Comments aren't available on this installation yet." } } }) });
  const panel = await open("Plan");
  fireEvent.click(await within(panel).findByRole("button", { name: "Comment on 1" }));
  fireEvent.change(within(panel).getByRole("textbox", { name: "Comment on 1" }), { target: { value: "Use jitter" } });
  fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
  await waitFor(() => expect(within(panel).getByTestId("comments-unavailable").textContent).toBe("Comments aren't available on this installation yet."));
  await waitFor(() => expect(within(panel).queryByRole("button", { name: /^Comment on/u })).toBeNull());
  expect([...f.storage].filter(([key, value]) => key.includes("plan-comment") && key.endsWith(":request") && value !== "null")).toEqual([]);
  expect(panel.textContent).not.toContain("didn't confirm this yet");
  f.close();
 });
});

describe("who may do what", () => {
 it("a viewer can comment and is told it is a note; a viewer never sees Resolve", async () => {
  const f = mountRail({ role: "other", comments: [comment("c-1", { kind: "note" })] });
  const panel = await open("Plan");
  await waitFor(() => expect(within(panel).getAllByRole("button", { name: /^Comment on/u }).length).toBeGreaterThan(0));
  expect(within(panel).getByTestId("comment-kind").textContent).toBe(COMMENT_KIND_WORDS.note);
  expect(within(panel).queryByRole("button", { name: /^Resolve/u })).toBeNull();
  f.close();
 });
 it("a person on People who cannot comment reads the threads and gets no box", async () => {
  const f = mountRail({ role: "viewer", comments: [comment("c-1", { kind: "review" })] });
  const panel = await open("Plan");
  await waitFor(() => expect(within(panel).getByTestId("comments-read-only").textContent).toBe(COMMENTS_READ_ONLY));
  expect(within(panel).getByText(/Say how long/u)).toBeTruthy();
  expect(within(panel).queryByRole("button", { name: /^Comment on/u })).toBeNull();
  expect(within(panel).queryByRole("button", { name: /^Resolve/u })).toBeNull();
  f.close();
 });
 it("a reader the page cannot place claims nothing and cannot resolve", async () => {
  const f = mountRail({ comments: [comment("c-1", { kind: "review" })] });
  const panel = await open("Plan");
  await waitFor(() => expect(within(panel).getByTestId("comment-who-reads-panel").textContent).toBe(COMMENTS_ARE_NOTES));
  expect(within(panel).queryByRole("button", { name: /^Resolve/u })).toBeNull();
  f.close();
 });
});

describe("comments on a design that carries its own design", () => {
 it("a new-format design has a comment box on each requirement it covers and one on the whole design, and the words about who reads a comment sit with them", async () => {
  const f = mountRail({ role: "owner", design: NEW_DESIGN });
  const panel = await open("Design");
  await within(panel).findByTestId("design-sections");
  await waitFor(() => expect(within(panel).getByRole("button", { name: "Comment on the design" })).toBeTruthy());
  expect(within(panel).getByRole("button", { name: "Comment on 1" })).toBeTruthy();
  expect(within(panel).getByRole("button", { name: "Comment on 2" })).toBeTruthy();
  expect(within(panel).getByTestId("comment-who-reads-panel").textContent).toBe(COMMENTS_GO_TO_ROVARA);
  f.close();
 });
 it("a comment on the whole design goes out with Code's document anchor, and a comment on a covered requirement as that claim", async () => {
  const f = mountRail({ role: "owner", design: NEW_DESIGN });
  const panel = await open("Design");
  await waitFor(() => expect(within(panel).getByRole("button", { name: "Comment on the design" })).toBeTruthy());
  fireEvent.click(within(panel).getByRole("button", { name: "Comment on the design" }));
  fireEvent.change(within(panel).getByRole("textbox", { name: "Comment on the design" }), { target: { value: "Why not the queue worker?" } });
  fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
  await waitFor(() => expect(f.sent).toHaveLength(1));
  expect(f.sent[0]!.body).toMatchObject({ document: "design", text: "Why not the queue worker?", anchor: "document" });
  await waitFor(() => expect(within(within(panel).getByTestId("design-comments")).getByText(/Why not the queue worker/u)).toBeTruthy());
  fireEvent.click(within(panel).getByRole("button", { name: "Comment on 2" }));
  fireEvent.change(within(panel).getByRole("textbox", { name: "Comment on 2" }), { target: { value: "Say what a key is" } });
  fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
  await waitFor(() => expect(f.sent).toHaveLength(2));
  expect(f.sent[1]!.body).toMatchObject({ document: "design", text: "Say what a key is", anchor: "claim:2" });
  await waitFor(() => expect(within(within(panel).getByTestId("design-cover-comments")).getByText(/Say what a key is/u)).toBeTruthy());
  f.close();
 });
 it("threads Code names back on the design (a claim, or no anchor for the whole document) show with their kind, and Rovara's answer", async () => {
  const f = mountRail({ role: "owner", design: NEW_DESIGN, comments: [
   comment("c-1", { document: "design", anchor: undefined, text: "Whole design remark", kind: "review", version: 1, handled: { outcome: "changed", reason: "", version: 2 } }),
   comment("c-2", { document: "design", anchor: "claim:1", text: "About requirement one", kind: "note", version: 1 }),
  ] });
  const panel = await open("Design");
  const whole = await within(panel).findByTestId("design-comments");
  expect(within(whole).getByText(/Whole design remark/u)).toBeTruthy();
  expect(within(whole).getByTestId("comment-kind").textContent).toBe(COMMENT_KIND_WORDS.review);
  expect(within(whole).getByTestId("comment-handled").textContent).toContain("Changed in v2");
  const covers = within(panel).getByTestId("design-cover-comments");
  expect(within(covers).getByText(/About requirement one/u)).toBeTruthy();
  expect(within(covers).getByTestId("comment-kind").textContent).toBe(COMMENT_KIND_WORDS.note);
  f.close();
 });
 it("the hint appears only where a box does: a reader who cannot comment sees the threads and no hint, and an installation without comments shows neither box nor hint", async () => {
  const viewer = mountRail({ role: "viewer", design: NEW_DESIGN, comments: [comment("c-1", { document: "design", anchor: undefined, text: "Whole design remark", kind: "review", version: 1 })] });
  const readOnly = await open("Design");
  await within(readOnly).findByTestId("design-sections");
  await waitFor(() => expect(within(readOnly).getByText(/Whole design remark/u)).toBeTruthy());
  expect(within(readOnly).queryByRole("button", { name: /^Comment on/u })).toBeNull();
  expect(within(readOnly).queryByTestId("comment-who-reads-panel")).toBeNull();
  viewer.close();
  const old = mountRail({ role: "owner", design: NEW_DESIGN, list: () => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Comments aren't available on this installation yet." } } }) });
  const none = await open("Design");
  await within(none).findByTestId("design-sections");
  await within(none).findByTestId("comments-unavailable");
  expect(within(none).queryByRole("button", { name: /^Comment on/u })).toBeNull();
  expect(within(none).queryByTestId("comment-who-reads-panel")).toBeNull();
  old.close();
 });
 it("a design with no requirements and no design of its own has no box, so no hint either", async () => {
  const f = mountRail({ role: "owner", design: { ...DESIGN, requirements: [] } });
  const panel = await open("Design");
  await waitFor(() => expect(within(panel).getByTestId("plan-body-design")).toBeTruthy());
  expect(within(panel).queryByRole("button", { name: /^Comment on/u })).toBeNull();
  expect(within(panel).queryByTestId("comment-who-reads-panel")).toBeNull();
  f.close();
 });
});
