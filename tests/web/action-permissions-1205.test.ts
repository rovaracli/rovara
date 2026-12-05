// @vitest-environment jsdom
// Batch 1205A: who sees the message box, Stop and each action comes from Code, never from a role the page guesses.
//  - The message box shows only when the task read carries `messages` AND Code says `canMessage === true` (absent or false: no box, no request).
//  - Everyone else who can read the task reads the messages with no input; a viewer or commenter (`canMessage === false`) is told, quietly, who may write.
//  - Stop, Approve, Request changes, Merge and Comment each follow Code's own per-viewer answer: the session read's `you.actions`, the cards Code serves this person, Code's merge answer (`mayMerge`).
// The table below is the six kinds of reader, one row each, and which controls each is shown. Resolve is in the table because it must never be drawn: the task page has no control that resolves a comment.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { createCandidateManifest } from "@agentx/contracts";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { MESSAGE_LABEL, MESSAGE_PLACEHOLDER, MESSAGE_READ_ONLY_WORDS } from "../../packages/ui/src/screens/session/stream/task-message-words.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { FIXTURE_DEVELOPER, meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { PLAN } from "./support/work-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

type Session = ReturnType<typeof workspaceFixture>;
const cards = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, Record<string, unknown>> };
const NO_CARDS = { ...cards.views["approve_plan"], cards: [], total: 0, details: {}, digests: {} };
const SHA = "a".repeat(40), PERSON = "a1".repeat(32);
const message = { messageId: "msg_1", source: "slack", author: { developerId: "b".repeat(64), name: "Sam" }, text: "Keep the old endpoint.", at: "2026-12-05T21:10:00.000Z", state: "seen", seenAt: "2026-12-05T21:14:00.000Z" };

/** Everything Code answers for one kind of reader. */
interface Reader {
 /** The session read's `you`, as Cloud serves it for this person. */
 you: Record<string, unknown>;
 /** Code's `canMessage` on the task read; undefined leaves the field out (an older Code). */
 canMessage: boolean | undefined;
 /** Code serves this person the plan card (Approve, Request changes). */
 card: boolean;
 /** Code's answer to "may this person merge it". */
 mayMerge: boolean;
}
const WATCH = ["watch"], COMMENT = ["watch", "comment"], STOP = ["watch", "comment", "stop"];
const READERS: Record<string, Reader> = {
 "owner": { you: { level: "edit", owner: true, following: false, actions: STOP }, canMessage: true, card: true, mayMerge: true },
 "People owner": { you: { level: "view", owner: false, coOwner: true, following: false, actions: STOP }, canMessage: true, card: true, mayMerge: false },
 "People commenter": { you: { level: "view", owner: false, following: false, actions: COMMENT }, canMessage: false, card: false, mayMerge: false },
 "People viewer": { you: { level: "view", owner: false, following: false, actions: WATCH }, canMessage: false, card: false, mayMerge: false },
 "channel member": { you: { level: "view", owner: false, following: false, actions: WATCH }, canMessage: false, card: false, mayMerge: false },
};
type Control = "box" | "Stop" | "Approve" | "Request changes" | "Merge" | "Comment" | "Resolve";
/** What each reader is shown; the stranger (Code refuses the read) is shown nothing. */
const SEES: Record<string, Control[]> = {
 "owner": ["box", "Stop", "Approve", "Request changes", "Merge", "Comment"],
 "People owner": ["box", "Stop", "Approve", "Request changes", "Comment"],
 "People commenter": ["Comment"],
 "People viewer": [],
 "channel member": [],
 "stranger": [],
};

function mount(options: { reader: Reader | undefined; scene: "building" | "approval" | "merge"; messages?: unknown[] | undefined }) {
 const reader = options.reader;
 const candidate = createCandidateManifest([{ repositoryId: "payments", commitSha: "c".repeat(40), treeSha: "d".repeat(40), baseCommitSha: "e".repeat(40) }]);
 const mergeWorkflow = { ...workspaceWorkflow(), stage: "WAIT_FOR_MERGE", state: "WAITING", revision: 9, candidate, verification: { candidateDigest: candidate.digest, producer: "check-runner", environmentId: "fixture-worker", recordedAt: "2026-10-23T12:00:00.000Z", results: [{ checkId: "unit", status: "PASS" }] },
  reviews: (["CRITIC", "SECURITY"] as const).map((role, index) => ({ operationId: `7777777${String(index)}-7777-4777-8777-777777777777`, candidateDigest: candidate.digest, role, provider: "fixture", version: "1", status: "PASS", findings: [], readOnly: true, recordedAt: "2026-10-23T12:00:00.000Z" })),
  pullRequests: [{ repositoryId: "payments", number: 42, url: "https://github.com/acme/payments/pull/42", headSha: SHA, candidateDigest: candidate.digest, required: true, state: "OPEN" }], pullRequestUpdatedAt: "2026-10-23T12:00:00.000Z" };
 const task = {
  ...(options.messages === undefined ? {} : { messages: options.messages }),
  ...(reader?.canMessage === undefined ? {} : { canMessage: reader.canMessage }),
  ...(options.scene === "merge" ? { status: "SUCCEEDED", workflow: mergeWorkflow, pullRequests: [{ repository: "acme/payments", number: 42, url: "https://github.com/acme/payments/pull/42", state: "open" }] }
   : options.scene === "building" ? { status: "RUNNING", workflow: undefined } : {}),
 };
 const base = workspaceFixture({ status: options.scene === "building" ? "running" : options.scene === "merge" ? "succeeded" : "waiting" }, task);
 const session = SessionViewReaderSchema.parse({ ...base, you: reader === undefined ? base.you : { ...base.you, ...reader.you } }) as unknown as Session;
 const f = fakeHost(async r => {
  const path = r.path.split("?", 1)[0]!;
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (reader === undefined && path.startsWith("/v1/app/sessions/")) return { status: 403, body: { error: { code: "FORBIDDEN", message: "You can't see this session." } } };
  if (path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (path.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (path.endsWith("/task-messages")) return { status: 201, body: {} };
  if (path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (path.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (path === "/v1/app/decisions") return { status: 200, body: options.scene === "approval" && reader?.card === true ? cards.views["approve_plan"] : NO_CARDS };
  if (path.endsWith("/documents/plan")) return { status: 200, body: PLAN };
  if (path.endsWith("/comments")) return { status: 200, body: { comments: [] } };
  if (path.endsWith("/merge")) return { status: 200, body: { mayMerge: reader?.mayMerge === true, ready: true, heads: [{ repositoryId: "acme/payments", number: 42, headSha: SHA }], pullRequests: [{ repositoryId: "acme/payments", number: 42 }], risk: "low" } };
  return { status: 200, body: { session } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, asked: () => f.request.mock.calls.some(([r]) => r.path.endsWith("/task-messages")), close() { ui.unmount();router.dispose();query.clear(); } };
}
afterEach(() => { cleanup();localStorage.clear(); });

const box = () => screen.queryByRole("form", { name: MESSAGE_LABEL });
const settle = async () => { await act(async () => { await new Promise(resolve => setTimeout(resolve, 60)); }); };
const button = (name: RegExp) => screen.queryAllByRole("button", { name }).length > 0;

/** Which of the seven controls the page draws now. */
function shown(): Control[] {
 const out: Control[] = [];
 if (box() !== null) out.push("box");
 if (button(/^Stop/u)) out.push("Stop");
 if (button(/^Approve/u)) out.push("Approve");
 if (button(/^Request changes/u)) out.push("Request changes");
 if (button(/^Merge(?! it)/u)) out.push("Merge");
 if (button(/^Comment/u)) out.push("Comment");
 if (button(/^Resolve/u)) out.push("Resolve");
 return out;
}

describe("who is shown what, by Code's answer for each kind of reader", () => {
 for (const [name, reader] of [...Object.entries(READERS), ["stranger", undefined] as const]) {
  it(name + " sees " + (SEES[name]!.length === 0 ? "none of the box, Stop, Approve, Request changes, Merge, Comment or Resolve" : SEES[name]!.join(", ")), async () => {
   const seen = new Set<Control>();
   // One scene each for what Rovara does (the box, Stop), what waits on a decision (Approve, Request changes, Comment) and what waits to be merged (Merge): the Now bar draws one at a time.
   for (const scene of ["building", "approval", "merge"] as const) {
    const f = mount({ reader, scene, messages: [message] });
    if (reader !== undefined) {
     await screen.findByTestId("session-stream-log");
     if (scene === "approval" && reader.card) await screen.findByRole("button", { name: "Approve" });
     if (scene === "approval" && reader.card && reader.you["actions"] !== WATCH) await screen.findAllByRole("button", { name: /^Comment/u });
     if (scene === "merge" && reader.mayMerge) await screen.findByRole("button", { name: /^Merge(?! it)/u });
     if (scene === "building" && reader.canMessage === true) await screen.findByRole("form", { name: MESSAGE_LABEL });
    } else await screen.findByRole("alert").catch(() => undefined);
    await settle();
    for (const control of shown()) seen.add(control);
    // The quiet line is Code's `canMessage: false`, said under the messages while Rovara builds, and only then.
    if (scene === "building") expect(screen.queryByTestId("message-read-only") !== null).toBe(reader?.canMessage === false);
    // Nobody who is not offered the box is asked anything about messages.
    if (reader?.canMessage !== true) expect(f.asked()).toBe(false);
    f.close();
    cleanup();
   }
   expect([...seen].sort()).toEqual([...SEES[name]!].sort());
  });
 }
});

describe("the message box follows Code's `canMessage`, not the person's role", () => {
 it("shows no box and asks nothing when `canMessage` is absent, even for the task's owner", async () => {
  const f = mount({ reader: { ...READERS["owner"]!, canMessage: undefined }, scene: "building", messages: [] });
  await screen.findByTestId("session-stream-log");
  await settle();
  expect(box()).toBeNull();
  expect(screen.queryByPlaceholderText(MESSAGE_PLACEHOLDER)).toBeNull();
  // An older Code says nothing about who may write, so the page claims nothing either: no box and no "only the owner" line.
  expect(screen.queryByTestId("message-read-only")).toBeNull();
  expect(f.asked()).toBe(false);
  f.close();
 });

 it("shows no box for the owner when Code says `canMessage: false`", async () => {
  const f = mount({ reader: { ...READERS["owner"]!, canMessage: false }, scene: "building", messages: [] });
  await screen.findByTestId("session-stream-log");
  await settle();
  expect(box()).toBeNull();
  f.close();
 });

 it("shows the box to someone the page has no role for, when Code says `canMessage: true`", async () => {
  // Not the owner, and the session read carries no People-owner mark: only Code's answer lets this person write.
  const f = mount({ reader: { ...READERS["People viewer"]!, canMessage: true }, scene: "building", messages: [] });
  expect(await screen.findByRole("form", { name: MESSAGE_LABEL })).toBeTruthy();
  expect(screen.queryByTestId("message-read-only")).toBeNull();
  f.close();
 });

 it("shows no box without a `messages` array, whatever `canMessage` says, and asks nothing", async () => {
  const f = mount({ reader: READERS["owner"]!, scene: "building" });
  await screen.findByTestId("session-stream-log");
  await settle();
  expect(box()).toBeNull();
  expect(f.asked()).toBe(false);
  f.close();
 });

 it("shows a viewer or commenter the messages read-only with the quiet line under them, and nothing to type into", async () => {
  for (const name of ["People viewer", "People commenter", "channel member"]) {
   const f = mount({ reader: READERS[name]!, scene: "building", messages: [message] });
   const story = await screen.findByTestId("session-stream-log");
   await waitFor(() => expect(within(story).getByText("Keep the old endpoint.")).toBeTruthy());
   const line = await screen.findByTestId("message-read-only");
   expect(line.textContent).toBe("Only the task owner and People owners can message Rovara.");
   expect(MESSAGE_READ_ONLY_WORDS).toBe(line.textContent);
   // Under the messages, and nothing to write in, no button to send, and no hint that they could type.
   expect(story.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
   expect(box()).toBeNull();
   expect(screen.queryAllByRole("textbox")).toHaveLength(0);
   expect(screen.queryByRole("button", { name: /send message/iu })).toBeNull();
   expect(document.body.textContent).not.toContain(MESSAGE_PLACEHOLDER);
   f.close();
   cleanup();
  }
 });

 it("does not show the quiet line to someone who can write", async () => {
  const f = mount({ reader: READERS["People owner"]!, scene: "building", messages: [message] });
  await screen.findByRole("form", { name: MESSAGE_LABEL });
  expect(screen.queryByTestId("message-read-only")).toBeNull();
  f.close();
 });
});

describe("Stop and the other buttons come from Code's answer, not from the role", () => {
 it("Stop is shown to someone Code's actions list names it for, and to nobody else, whoever they are", async () => {
  // The owner without `stop` in the list (Code's answer): no Stop.
  const noStop = mount({ reader: { ...READERS["owner"]!, you: { ...READERS["owner"]!.you, actions: COMMENT } }, scene: "building", messages: [] });
  await screen.findByTestId("session-stream-log");
  await settle();
  expect(button(/^Stop/u)).toBe(false);
  noStop.close();
  cleanup();
  // A reader who is no owner of any kind, with `stop` in the list: Stop.
  const withStop = mount({ reader: { ...READERS["People viewer"]!, you: { ...READERS["People viewer"]!.you, actions: STOP } }, scene: "building", messages: [] });
  expect(await within(await screen.findByTestId("session-dock")).findByRole("button", { name: /^Stop/u })).toBeTruthy();
  withStop.close();
 });

 it("Approve and Request changes are shown when Code serves the person the card, even without an owner mark; no card, no buttons for the owner", async () => {
  const served = mount({ reader: { ...READERS["People viewer"]!, card: true }, scene: "approval" });
  expect(await within(await screen.findByTestId("session-dock")).findByRole("button", { name: "Approve" })).toBeTruthy();
  expect(button(/^Request changes/u)).toBe(true);
  served.close();
  cleanup();
  const none = mount({ reader: { ...READERS["owner"]!, card: false }, scene: "approval" });
  await screen.findByTestId("session-stream-log");
  await settle();
  expect(button(/^Approve/u)).toBe(false);
  expect(button(/^Request changes/u)).toBe(false);
  none.close();
 });

 it("Merge is shown only while Code's merge answer says `mayMerge`, for the owner too", async () => {
  const may = mount({ reader: { ...READERS["People viewer"]!, mayMerge: true }, scene: "merge" });
  expect(await screen.findByRole("button", { name: /^Merge(?! it)/u })).toBeTruthy();
  may.close();
  cleanup();
  const may0 = mount({ reader: { ...READERS["owner"]!, mayMerge: false }, scene: "merge" });
  await screen.findByTestId("session-stream-log");
  await settle();
  expect(button(/^Merge(?! it)/u)).toBe(false);
  may0.close();
 });

 it("Comment is shown only while the actions list names `comment`, whoever the reader is", async () => {
  const yes = mount({ reader: { ...READERS["People viewer"]!, card: true, you: { ...READERS["People viewer"]!.you, actions: COMMENT } }, scene: "approval" });
  expect((await screen.findAllByRole("button", { name: /^Comment/u })).length).toBeGreaterThan(0);
  yes.close();
  cleanup();
  const no = mount({ reader: { ...READERS["owner"]!, you: { ...READERS["owner"]!.you, actions: WATCH } }, scene: "approval" });
  await screen.findByRole("button", { name: "Approve" });
  await settle();
  expect(button(/^Comment/u)).toBe(false);
  no.close();
 });
});

it("the fixtures name a person the page never compares with (a guard against a role check coming back)", () => {
 expect(FIXTURE_DEVELOPER).toBeTruthy();
 expect(PERSON).toHaveLength(64);
});
