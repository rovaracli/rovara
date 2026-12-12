// @vitest-environment jsdom
// Batch 1204AG (website): comments on requirements, design and plan; Rovara reads review comments on Request changes (Code API 1.27, Rovara-Code #1886). Each test below fails without its change.
import { beforeEach, describe, expect, it } from "vitest";
import { readCommentView } from "../../packages/ui/src/api/work.js";
import { COMMENT_KIND_WORDS, anchorFor, commentsOn, commentKindLabel, commentStanding, handledWords, reviewWaiting } from "../../packages/ui/src/screens/session/plan-comment.js";

beforeEach(() => { localStorage.clear(); });
const at = "2026-10-23T12:00:00.000Z";
type Raw = Record<string, unknown>;
const comment = (id: string, over: Raw = {}): Raw => ({ commentId: id, document: "plan", author: { name: "Sam" }, text: "Say how long", at, rev: 1, resolved: false, anchor: "claim:1", version: 2, ...over });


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

describe("kind labels, header words and Rovara's answers", () => {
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
});
